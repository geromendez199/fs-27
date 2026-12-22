// Same-origin tabs can use a direct channel when both endpoints are on this device.
export function localBridge(id, incoming) {
  if (!window.BroadcastChannel) return null;
  const channel = new BroadcastChannel(id);
  const me = crypto.randomUUID(),
    links = new Map();
  let accepting = false,
    closed = false;
  function send(to, kind, data) {
    if (!closed) channel.postMessage({ from: me, to, kind, data });
  }
  function link(other) {
    const handlers = {};
    const c = {
      open: false,
      dataChannel: { bufferedAmount: 0 },
      on(event, fn) {
        handlers[event] = fn;
      },
      send(data) {
        send(other, "payload", data);
      },
      close() {
        send(other, "bye");
        c.end();
      },
      end() {
        if (!links.delete(other)) return;
        c.open = false;
        handlers.close?.();
      },
      receive(data) {
        handlers.data?.(data);
      },
      ready() {
        c.open = true;
        handlers.open?.();
      },
    };
    links.set(other, c);
    return c;
  }
  let found;
  channel.onmessage = ({ data: m }) => {
    if (m.to && m.to !== me) return;
    if (m.kind === "find" && accepting) send(m.from, "available");
    if (m.kind === "available" && found) {
      const accept = found;
      found = null;
      const c = link(m.from);
      accept(c);
      c.ready();
      send(m.from, "connect");
    }
    if (m.kind === "connect" && accepting && !links.has(m.from)) {
      const c = link(m.from);
      incoming(c);
      c.ready();
    }
    if (m.kind === "payload") links.get(m.from)?.receive(m.data);
    if (m.kind === "bye") links.get(m.from)?.end();
  };
  return {
    host() {
      accepting = true;
    },
    find(accept, fallback) {
      found = accept;
      send(null, "find");
      setTimeout(() => {
        if (found && !closed) {
          found = null;
          fallback();
        }
      }, 400);
    },
    close() {
      for (const c of links.values()) c.close();
      closed = true;
      channel.close();
    },
  };
}
