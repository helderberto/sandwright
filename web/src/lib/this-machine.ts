// The page came by the machine's loopback names. A paired device opens it by a LAN name.
export const isThisMachine = (hostname = window.location.hostname) =>
  hostname === 'localhost' || hostname === '127.0.0.1';
