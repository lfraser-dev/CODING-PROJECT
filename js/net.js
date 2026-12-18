'use strict';
// Online play. Three ways to connect, all with the same little API:
//  * MQTT (default): a free public message server over a secure websocket, the same kind of connection
//    normal websites use, so it works across home networks and most school/work wifi.
//    Room topics: roadworks/v2/<CODE>/room (retained "this room exists"), /h (to the host), /all, /c/<id>, /st (car positions).
//  * PeerJS (backup, or ?net=peer): direct WebRTC between browsers; can fail between some networks.
//  * BroadcastChannel (?net=local): two tabs on one computer, for testing.

const Net = (() => {
  const MQTT_LIBS = ['https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js', 'https://unpkg.com/mqtt@5.10.1/dist/mqtt.min.js', 'https://cdn.jsdelivr.net/npm/mqtt@4.3.7/dist/mqtt.min.js'];
  // several free public servers: we use every one that works, so one being down or overloaded doesn't stop the game
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  // a server that accepts the connection and then never answers mustn't hang the game: give each step a deadline
  const within = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });
  const PEER_LIBS = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
  const PEER_PREFIX = 'roadworks-v2-';
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' }] };
  const rid = () => Math.random().toString(36).slice(2, 10);
  const want = new URLSearchParams(location.search).get('net');
  const loaders = {};
  function loadScript(key, srcs, ok) {
    if (ok()) return Promise.resolve();
    if (loaders[key]) return loaders[key];
    return (loaders[key] = new Promise((resolve, reject) => {
      let i = 0;
      const next = () => {
        if (i >= srcs.length) { loaders[key] = null; reject(new Error("Couldn't load the online library. Check your internet connection.")); return; }
        const s = document.createElement('script'); s.src = srcs[i++]; s.async = true;
        s.onload = () => ok() ? resolve() : next();
        s.onerror = () => { s.remove(); next(); };
        document.head.appendChild(s);
      };
      next();
    }));
  }
  const text = m => typeof m === 'string' ? m : new TextDecoder().decode(m);

  let T = null; // the active transport
  let H = {};   // handlers: onMsg(from, m), onLeave(id)

  // ================= MQTT =================
  function mqttConnect(url, id, will) {
    return new Promise((resolve, reject) => {
      let done = false;
      const cl = window.mqtt.connect(url, { clientId: 'rw_' + id, clean: true, keepalive: 40, connectTimeout: 7000, reconnectPeriod: 2000, protocolVersion: 4, will });
      const t = setTimeout(() => { if (!done) { done = true; try { cl.end(true); } catch (e) { /* ignore */ } reject(new Error('timeout')); } }, 8000);
      cl.once('connect', () => { if (done) return; done = true; clearTimeout(t); resolve(cl); });
      cl.on('error', e => { if (done) return; done = true; clearTimeout(t); try { cl.end(true); } catch (x) { /* ignore */ } reject(e); });
    });
  }
  const sub = (cl, topic) => new Promise((res, rej) => cl.subscribe(topic, { qos: 1 }, e => e ? rej(e) : res()));
  // is there a room with this code on this server? (the host keeps a retained message on .../room)
  function roomThere(cl, base) {
    return new Promise(resolve => {
      const t = setTimeout(() => { cl.removeListener('message', on); resolve(null); }, 4500);   // (slow connections take a while to hand over the retained message)
      const on = (topic, msg) => { if (topic !== base + 'room') return; const b = text(msg); if (!b) return; try { clearTimeout(t); cl.removeListener('message', on); resolve(JSON.parse(b)); } catch (e) { /* ignore */ } };
      cl.on('message', on);
      sub(cl, base + 'room').catch(() => resolve(null));
    });
  }

  // the host opens the room on EVERY server it can reach (not just the first), so a friend whose network blocks one of the
  // servers still finds the room on another. Each player talks to the host through the server they joined on; car positions
  // are passed on between servers by the host
  async function mqttHost(code) {
    await loadScript('mqtt', MQTT_LIBS, () => window.mqtt && window.mqtt.connect);
    const id = 'h' + rid(), base = 'roadworks/v2/' + code + '/', cls = [], via = new Map(), known = new Set();
    const roomMsg = () => JSON.stringify({ host: id, t: Date.now() });
    const attach = async cl => {
      cl.on('message', (topic, msg) => {
        let o; try { o = JSON.parse(text(msg)); } catch (e) { return; }
        if (!o || o.from === id || o.r) return;   // (o.r: our own relay of someone else's message)
        if (topic === base + 'h') {
          via.set(o.from, cl);
          if (o.m && o.m.t === 'bye') { known.delete(o.from); via.delete(o.from); H.onLeave && H.onLeave(o.from, !!o.m.drop); return; }   // drop: their connection died (they may well be back in a few seconds)
          known.add(o.from); H.onMsg(o.from, o.m);
        } else if (topic === base + 'st') {
          H.onMsg(o.from, o.m);
          for (const c2 of cls) if (c2 !== cl && c2.connected) c2.publish(base + 'st', JSON.stringify({ from: o.from, m: o.m, r: 1 }), { qos: 0 });   // pass it on to players on the other servers
        }
      });
      cl.on('connect', () => cl.publish(base + 'room', roomMsg(), { retain: true, qos: 1 }));
      await within((async () => { await sub(cl, base + 'h'); await sub(cl, base + 'st'); await new Promise((res, rej) => cl.publish(base + 'room', roomMsg(), { retain: true, qos: 1 }, e => e ? rej(e) : res())); })(), 7000);
      if (closed) throw new Error('closed');
      cls.push(cl);   // only servers that really work carry the game
      return cl;
    };
    let closed = false;
    const will = { topic: base + 'room', payload: '', retain: true, qos: 1 };
    // connect to every server at once and get each one ready (subscribed, room posted); carry on as soon as one is fully
    // ready, the rest join in the background. A server that fails or hangs is just dropped
    const tries = BROKERS.map((url, i) => mqttConnect(url, id + '_' + i, will).then(c => attach(c).catch(e => { try { c.end(true); } catch (x) { /* ignore */ } throw e; })));
    const first = await new Promise(resolve => { let left = tries.length; tries.forEach(p => p.then(c => resolve(c)).catch(() => { if (--left === 0) resolve(null); })); });
    if (!first) throw new Error("Couldn't reach any of the online servers. Your network might be blocking them: try another wifi or a phone hotspot.");
    const pubAll = (topic, o, qos = 1) => { for (const c of cls) if (c.connected) c.publish(topic, JSON.stringify(o), { qos }); };
    T = {
      kind: 'mqtt', role: 'host', myId: id,
      send() {},
      sendTo(to, m) { const c = via.get(to); if (c && c.connected) c.publish(base + 'c/' + to, JSON.stringify({ from: id, m }), { qos: 1 }); else pubAll(base + 'c/' + to, { from: id, m }); },
      broadcast(m, except) { pubAll(base + 'all', { from: id, m, except }); },
      share(m) { pubAll(base + 'st', { from: id, m }, 0); },
      close() { closed = true; try { for (const c of cls) c.publish(base + 'room', '', { retain: true, qos: 1 }); pubAll(base + 'all', { from: id, m: { t: 'hostgone' } }); } catch (e) { /* ignore */ } setTimeout(() => { for (const c of cls) try { c.end(true); } catch (e) { /* ignore */ } }, 400); },
      peers: () => [...known],
    };
    return id;
  }

  async function mqttJoin(code, pid) {
    await loadScript('mqtt', MQTT_LIBS, () => window.mqtt && window.mqtt.connect);
    const id = pid || 'c' + rid(), base = 'roadworks/v2/' + code + '/';
    const will = { topic: base + 'h', payload: JSON.stringify({ from: id, m: { t: 'bye', drop: 1 } }), retain: false, qos: 1 };
    // ask every server at once; use the one that has the room
    let reached = 0;
    const tries = BROKERS.map((url, i) => mqttConnect(url, id + i, will).then(async c => {
      reached++;
      try {
        if (await roomThere(c, base)) { await within(Promise.all([sub(c, base + 'all'), sub(c, base + 'c/' + id), sub(c, base + 'st')]), 6000); return c; }
      } catch (e) { /* this server has the room but isn't answering properly: try the others */ }
      try { c.end(true); } catch (e) { /* ignore */ }
      return null;
    }).catch(() => null));
    let chosen = null;
    const cl = await new Promise(resolve => {
      let left = tries.length;
      tries.forEach(p => p.then(c => {
        if (c && !chosen) { chosen = c; resolve(c); }
        else if (c) try { c.end(true); } catch (e) { /* ignore */ }
        if (--left === 0) resolve(chosen);
      }));
    });
    if (!cl) throw new Error(!reached ? "Couldn't reach the online server. Your network might be blocking it: try another wifi or a phone hotspot."
      : reached < BROKERS.length ? `Couldn't find room ${code}. Check the code, and that the host is on the room screen. If it's right, your network is blocking some of the game's servers: try another wifi or a phone hotspot.`
      : `No room with code ${code}. Check the code, and that the host is still on the room screen.`);
    let hostGone = false, goneT = 0, hostId = null;
    const alive = () => { if (goneT) { clearTimeout(goneT); goneT = 0; } };
    cl.on('message', (topic, msg) => {
      const b = text(msg);
      if (topic === base + 'room') {
        if (b) { alive(); try { hostId = JSON.parse(b).host || hostId; } catch (e) { /* ignore */ } return; }
        // the room vanished: either the host left, or their wifi blipped. Give them 15 s to come back before giving up
        if (!hostGone && !goneT) goneT = setTimeout(() => { goneT = 0; if (!hostGone) { hostGone = true; H.onLeave && H.onLeave('host'); } }, 15000);
        return;
      }
      let o; try { o = JSON.parse(b); } catch (e) { return; }
      if (!o || o.from === id) return;
      if (hostId && o.from === hostId) alive();
      if (topic === base + 'all') { if (o.except === id) return; if (o.m && o.m.t === 'hostgone') { if (!hostGone) { hostGone = true; H.onLeave && H.onLeave('host'); } return; } H.onMsg('host', o.m); }
      else if (topic === base + 'c/' + id) H.onMsg('host', o.m);
      else if (topic === base + 'st') H.onMsg(o.from, o.m);
    });
    cl.on('connect', () => H.onBack && H.onBack());   // (already connected, so this only fires when it reconnects after a blip: say hello again)
    cl.on('offline', () => H.onDrop && H.onDrop()); cl.on('close', () => H.onDrop && H.onDrop());
    const pub = (topic, o, qos = 1) => { if (cl.connected) cl.publish(topic, JSON.stringify(o), { qos }); };
    T = {
      kind: 'mqtt', role: 'client', myId: id,
      send(m) { pub(base + 'h', { from: id, m }); },
      sendTo() {}, broadcast() {},
      share(m) { pub(base + 'st', { from: id, m }, 0); },
      close() { try { pub(base + 'h', { from: id, m: { t: 'bye' } }); } catch (e) { /* ignore */ } setTimeout(() => { try { cl.end(true); } catch (e) { /* ignore */ } }, 300); },
      peers: () => [],
    };
    return id;
  }

  // ================= PeerJS =================
  function openPeer(id) {
    return new Promise((resolve, reject) => {
      const p = id ? new window.Peer(id, { debug: 0, config: ICE }) : new window.Peer({ debug: 0, config: ICE });
      const t = setTimeout(() => { p.destroy(); reject(new Error("Couldn't reach the matchmaking server.")); }, 12000);
      const onErr = e => { clearTimeout(t); p.destroy(); reject(e); };
      p.on('error', onErr);
      p.on('open', () => { clearTimeout(t); p.off('error', onErr); resolve(p); });
    });
  }
  async function peerHost(code) {
    await loadScript('peer', PEER_LIBS, () => window.Peer);
    let p;
    try { p = await openPeer(PEER_PREFIX + code); }
    catch (e) { throw new Error(e && e.type === 'unavailable-id' ? 'That room code is already in use. Try again.' : (e.message || 'Could not open the room.')); }
    const conns = new Map();
    p.on('connection', c => {
      c.on('open', () => conns.set(c.peer, c));
      c.on('data', m => H.onMsg(c.peer, m));
      const gone = () => { if (conns.get(c.peer) === c) { conns.delete(c.peer); H.onLeave && H.onLeave(c.peer); } };
      c.on('close', gone); c.on('error', gone);
    });
    p.on('error', () => { /* keep the room open */ });
    p.on('disconnected', () => { try { p.reconnect(); } catch (e) { /* ignore */ } });
    const send = (c, m) => { if (c && c.open) try { c.send(m); } catch (e) { /* closed */ } };
    T = {
      kind: 'peer', role: 'host', myId: p.id,
      send() {},
      sendTo(to, m) { send(conns.get(to), m); },
      broadcast(m, except) { for (const [k, c] of conns) if (k !== except) send(c, m); },
      share(m) { this.broadcast(m); },
      close() { for (const [, c] of conns) try { c.close(); } catch (e) { /* ignore */ } try { p.destroy(); } catch (e) { /* ignore */ } },
      peers: () => [...conns.keys()],
    };
    return p.id;
  }
  async function peerJoin(code) {
    await loadScript('peer', PEER_LIBS, () => window.Peer);
    const p = await openPeer();
    const c = await new Promise((resolve, reject) => {
      const c = p.connect(PEER_PREFIX + code, { reliable: true, serialization: 'json' });
      const t = setTimeout(() => { c.close(); reject(new Error("Found the room but couldn't connect to it. One of your networks is blocking direct connections.")); }, 15000);
      p.on('error', e => { if (e && e.type === 'peer-unavailable') { clearTimeout(t); reject(new Error('No room with that code.')); } });
      c.on('open', () => { clearTimeout(t); resolve(c); });
    });
    c.on('data', m => H.onMsg('host', m));
    const gone = () => H.onLeave && H.onLeave('host');
    c.on('close', gone); c.on('error', gone);
    const send = m => { if (c.open) try { c.send(m); } catch (e) { /* closed */ } };
    T = {
      kind: 'peer', role: 'client', myId: p.id,
      send, sendTo() {}, broadcast() {}, share: send,
      close() { try { c.close(); } catch (e) { /* ignore */ } try { p.destroy(); } catch (e) { /* ignore */ } },
      peers: () => [],
    };
    return p.id;
  }

  // ================= BroadcastChannel (testing) =================
  function localHost(code) {
    const id = 'h' + rid(), bc = new BroadcastChannel('roadworks-' + code), known = new Set();
    bc.onmessage = e => {
      const { from, to, m } = e.data || {};
      if (!from || from === id) return;
      if (to === 'st') { H.onMsg(from, m); return; }
      if (to !== 'host') return;
      if (m && m.t === 'bye') { known.delete(from); H.onLeave && H.onLeave(from); return; }
      known.add(from); H.onMsg(from, m);
    };
    T = {
      kind: 'local', role: 'host', myId: id,
      send() {},
      sendTo(to, m) { bc.postMessage({ from: id, to, m }); },
      broadcast(m, except) { bc.postMessage({ from: id, to: '*', m, except }); },
      share(m) { bc.postMessage({ from: id, to: 'st', m }); },
      close() { bc.postMessage({ from: id, to: '*', m: { t: 'hostgone' } }); bc.close(); },
      peers: () => [...known],
    };
    return id;
  }
  function localJoin(code, pid) {
    const id = pid || 'c' + rid(), bc = new BroadcastChannel('roadworks-' + code);
    bc.onmessage = e => {
      const { from, to, m, except } = e.data || {};
      if (!from || from === id) return;
      if (to === 'st') { H.onMsg(from, m); return; }
      if ((to === id || to === '*') && except !== id) { if (m && m.t === 'hostgone') H.onLeave && H.onLeave('host'); else H.onMsg('host', m); }
    };
    addEventListener('beforeunload', () => bc.postMessage({ from: id, to: 'host', m: { t: 'bye' } }));
    T = {
      kind: 'local', role: 'client', myId: id,
      send(m) { bc.postMessage({ from: id, to: 'host', m }); },
      sendTo() {}, broadcast() {},
      share(m) { bc.postMessage({ from: id, to: 'st', m }); },
      close() { bc.postMessage({ from: id, to: 'host', m: { t: 'bye' } }); bc.close(); },
      peers: () => [],
    };
    return id;
  }

  // ================= public =================
  async function host(code, handlers) {
    H = handlers;
    if (want === 'local') return localHost(code);
    if (want === 'peer') return peerHost(code);
    try { return await mqttHost(code); }
    catch (e) { console.warn('[roadworks] message server failed, trying direct connections', e); return peerHost(code); }
  }
  // pid: the id we had last time in this room (kept for this tab), so a refresh or a dropped connection comes back as the same player
  async function join(code, handlers, pid) {
    H = handlers;
    if (want === 'local') return localJoin(code, pid);
    if (want === 'peer') return peerJoin(code);
    let err;
    try { return await mqttJoin(code, pid); } catch (e) { err = e; }
    // maybe the host could only open a direct-connection room
    try { return await peerJoin(code); } catch (e) { throw err; }
  }
  return {
    host, join,
    send: m => T && T.send(m),
    sendTo: (id, m) => T && T.sendTo(id, m),
    broadcast: (m, ex) => T && T.broadcast(m, ex),
    share: m => T && T.share(m),          // car positions: goes to everyone
    close() { try { T && T.close(); } catch (e) { /* ignore */ } T = null; },
    get myId() { return T && T.myId; }, get role() { return T && T.role; }, get kind() { return T && T.kind; },
    peers: () => T ? T.peers() : [],
  };
})();
