// This small catalogue stores version names and discovery links, not artwork permissions.
(() => {
  const root = (globalThis.Mikuvas = globalThis.Mikuvas || {});
  root.officialTypes = [
    { id:'classic', name:'Original / V2', source:'https://piapro.net/intl/en_character.html' },
    { id:'append', name:'Append', source:'https://ec.crypton.co.jp/pages/prod/virtualsinger/cv01a' },
    { id:'v3', name:'V3', source:'https://sonicwire.com/product/43941' },
    { id:'v4x', name:'V4X', source:'https://sonicwire.com/product/43901' },
    { id:'v4-chinese', name:'V4 Chinese', source:'https://sonicwire.com/product/43951' },
    { id:'nt', name:'NT', source:'https://sonicwire.com/product/43931' },
    { id:'super-pack', name:'Super Pack', source:'https://sonicwire.com/product/44001' },
    { id:'v6', name:'V6', source:'https://sonicwire.com/product/44203' },
    { id:'snow', name:'Snow Miku', source:'https://snowmiku.com/' },
    { id:'sakura', name:'Sakura Miku', source:'https://piapro.net/intl/en_character.html' },
    { id:'magical-mirai', name:'Magical Mirai', source:'https://magicalmirai.com/' },
    { id:'racing', name:'Racing Miku', source:'https://www.goodsmileracing.com/' },
    { id:'other', name:'Other / custom', source:'https://piapro.net/intl/en_character.html' }
  ];
})();
