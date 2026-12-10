'use strict';
// Online play. The host's browser registers a room code with PeerJS (free WebRTC with a public
// matchmaking server); everyone else connects straight to the host, and the host passes messages on.
// Add ?net=local to the address to use a BroadcastChannel instead (two tabs on one computer, no internet).

const Net = (() => {
  const SRC = ['https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js', 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
  const PREFIX = 'roadworks-v1-';
  let loading = null;
  const state = { role: null, myId: null, conns: new Map(), up: null, peer: null, bc: null, onMsg: null, onLeave: null, onJoin: null };

  function loadPeer() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (loading) return loading;
    loading = new Promise((resolve, reject) => {
      let i = 0;
      const next = () => {
        if (i >= SRC.length) { loading = null; reject(new Error("Couldn't load the online library. Check your internet connection.")); return; }
        const s = document.createElement('script'); s.src = SRC[i++]; s.async = true;
        s.onload = () => window.Peer ? resolve(window.Peer) : next();
        s.onerror = () => { s.remove(); next(); };
        document.head.appendChild(s);
      };
      next();
    });
    return loading;
  }
  const rid = () => Math.random().toString(36).slice(2, 10);
  const local = () => new URLSearchParams(location.search).get('net') === 'local';

  function openPeer(Peer, id) {
    return new Promise((resolve, reject) => {
      const p = id ? new Peer(id, { debug: 0 }) : new Peer({ debug: 0 });
      const t = setTimeout(() => { p.destroy(); reject(new Error('The matchmaking server did not answer.')); }, 12000);
      p.on('open', () => { clearTimeout(t); resolve(p); });
      p.on('error', e => { clearTimeout(t); p.destroy(); reject(e); });
    });
  }

  // ---------- host ----------
  async function host(code, h) {
    Object.assign(state, { role: 'host', onMsg: h.onMsg, onLeave: h.onLeave, onJoin: h.onJoin, conns: new Map() });
    if (local()) {
      state.myId = 'host-' + rid();
      state.bc = new BroadcastChannel(PREFIX + code);
      state.bc.onmessage = e => {
        const { from, to, m } = e.data || {};
        if (to !== 'host' || !from) return;
        if (!state.conns.has(from)) { state.conns.set(from, { local: true }); state.onJoin && state.onJoin(from); }
        if (m && m.t === 'bye') { state.conns.delete(from); state.onLeave && state.onLeave(from); return; }
        state.onMsg(from, m);
      };
      return state.myId;
    }
    const Peer = await loadPeer();
    let p;
    try { p = await openPeer(Peer, PREFIX + code); }
    catch (e) { throw new Error(e && e.type === 'unavailable-id' ? 'That room code is already in use. Try again.' : (e.message || 'Could not open the room.')); }
    state.peer = p; state.myId = p.id;
    p.on('connection', c => {
      c.on('open', () => { state.conns.set(c.peer, c); state.onJoin && state.onJoin(c.peer); });
      c.on('data', m => state.onMsg(c.peer, m));
      const gone = () => { if (state.conns.get(c.peer) === c) { state.conns.delete(c.peer); state.onLeave && state.onLeave(c.peer); } };
      c.on('close', gone); c.on('error', gone);
    });
    p.on('disconnected', () => { try { p.reconnect(); } catch (e) { /* ignore */ } });
    return state.myId;
  }

  // ---------- join ----------
  async function join(code, h) {
    Object.assign(state, { role: 'client', onMsg: h.onMsg, onLeave: h.onLeave });
    if (local()) {
      state.myId = 'c-' + rid();
      state.bc = new BroadcastChannel(PREFIX + code);
      state.bc.onmessage = e => { const { from, to, m, except } = e.data || {}; if (from === 'host' && (to === state.myId || to === '*') && except !== state.myId) state.onMsg('host', m); };
      addEventListener('beforeunload', () => send({ t: 'bye' }));
      return state.myId;
    }
    const Peer = await loadPeer();
    const p = await openPeer(Peer);
    state.peer = p; state.myId = p.id;
    const c = await new Promise((resolve, reject) => {
      const c = p.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      const t = setTimeout(() => { c.close(); reject(new Error('No room with that code.')); }, 10000);
      p.on('error', e => { if (e && e.type === 'peer-unavailable') { clearTimeout(t); reject(new Error('No room with that code.')); } });
      c.on('open', () => { clearTimeout(t); resolve(c); });
    });
    state.up = c;
    c.on('data', m => state.onMsg('host', m));
    const gone = () => { if (state.up === c) { state.up = null; state.onLeave && state.onLeave('host'); } };
    c.on('close', gone); c.on('error', gone);
    return state.myId;
  }

  // client -> host
  function send(m) {
    if (state.bc) { state.bc.postMessage({ from: state.myId, to: 'host', m }); return; }
    if (state.up && state.up.open) try { state.up.send(m); } catch (e) { /* closed */ }
  }
  // host -> one / everyone
  function sendTo(id, m) {
    if (state.bc) { state.bc.postMessage({ from: 'host', to: id, m }); return; }
    const c = state.conns.get(id); if (c && c.open) try { c.send(m); } catch (e) { /* closed */ }
  }
  function broadcast(m, except) {
    if (state.bc) { state.bc.postMessage({ from: 'host', to: '*', m, except }); return; }
    for (const [id, c] of state.conns) if (id !== except && c.open) try { c.send(m); } catch (e) { /* closed */ }
  }
  function close() {
    try { if (state.role === 'client') send({ t: 'bye' }); } catch (e) { /* ignore */ }
    try { if (state.bc) state.bc.close(); } catch (e) { /* ignore */ }
    try { if (state.up) state.up.close(); } catch (e) { /* ignore */ }
    for (const [, c] of state.conns) try { c.close && c.close(); } catch (e) { /* ignore */ }
    try { if (state.peer) state.peer.destroy(); } catch (e) { /* ignore */ }
    Object.assign(state, { role: null, myId: null, conns: new Map(), up: null, peer: null, bc: null });
  }
  return { host, join, send, sendTo, broadcast, close, get myId() { return state.myId; }, get role() { return state.role; }, peers: () => [...state.conns.keys()] };
})();
