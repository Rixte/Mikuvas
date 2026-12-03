/* Local development only: real background handlers with persistent mock browser storage. */
(() => {
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem('mikuvas-mock-storage') || '{}'); } catch { /* Fresh fixture. */ }
  const listeners = new Set(); let receiver;
  window.chrome = {
    storage: {
      local: {
        get:async keys => Object.fromEntries(keys.map(key => [key, structuredClone(stored[key])])),
        set:async values => {
          const next = {...stored,...structuredClone(values)};
          localStorage.setItem('mikuvas-mock-storage',JSON.stringify(next));
          const changes=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{oldValue:stored[key],newValue:structuredClone(value)}]));
          stored=next; for(const listener of listeners) listener(changes,'local');
        }
      },
      onChanged:{addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn)}
    },
    runtime:{getURL:rel=>new URL('../../'+rel,location.href).href,onMessage:{addListener:fn=>{receiver=fn;}},sendMessage:message=>new Promise(resolve=>receiver(message,{},resolve))},
    permissions:{contains:async()=>true,request:async()=>true,remove:async()=>true},
    scripting:{unregisterContentScripts:async()=>{},registerContentScripts:async()=>{}}
  };
})();
