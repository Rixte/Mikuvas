(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});

  /**
   * Compact offline fallback champion roster used only if Riot Data Dragon CDN
   * cannot be reached (e.g., offline first run or restricted campus firewall).
   */
  root.FALLBACK_DDRAGON_VERSION = '15.2.1';

  root.FALLBACK_CHAMPIONS = [
    { id: 'Ahri', name: 'Ahri', title: 'the Nine-Tailed Fox', tags: ['Mage', 'Assassin'] },
    { id: 'Akali', name: 'Akali', title: 'the Rogue Assassin', tags: ['Assassin'] },
    { id: 'Braum', name: 'Braum', title: 'the Heart of the Freljord', tags: ['Support', 'Tank'] },
    { id: 'Caitlyn', name: 'Caitlyn', title: 'the Sheriff of Piltover', tags: ['Marksman'] },
    { id: 'Darius', name: 'Darius', title: 'the Hand of Noxus', tags: ['Fighter', 'Tank'] },
    { id: 'Ekko', name: 'Ekko', title: 'the Boy Who Shattered Time', tags: ['Assassin', 'Fighter'] },
    { id: 'Ezreal', name: 'Ezreal', title: 'the Prodigal Explorer', tags: ['Marksman', 'Mage'] },
    { id: 'Garen', name: 'Garen', title: 'The Might of Demacia', tags: ['Fighter', 'Tank'] },
    { id: 'Jinx', name: 'Jinx', title: 'the Loose Cannon', tags: ['Marksman'] },
    { id: 'Kaisa', name: "Kai'Sa", title: 'Daughter of the Void', tags: ['Marksman', 'Mage'] },
    { id: 'Katarina', name: 'Katarina', title: 'the Sinister Blade', tags: ['Assassin', 'Mage'] },
    { id: 'Kayn', name: 'Kayn', title: 'the Shadow Reaper', tags: ['Fighter', 'Assassin'] },
    { id: 'LeeSin', name: 'Lee Sin', title: 'the Blind Monk', tags: ['Fighter', 'Assassin'] },
    { id: 'Leona', name: 'Leona', title: 'the Radiant Dawn', tags: ['Tank', 'Support'] },
    { id: 'Lux', name: 'Lux', title: 'the Lady of Luminosity', tags: ['Mage', 'Support'] },
    { id: 'MissFortune', name: 'Miss Fortune', title: 'the Bounty Hunter', tags: ['Marksman', 'Mage'] },
    { id: 'Morgana', name: 'Morgana', title: 'the Fallen', tags: ['Mage', 'Support'] },
    { id: 'Orianna', name: 'Orianna', title: 'the Lady of Clockwork', tags: ['Mage', 'Support'] },
    { id: 'Syndra', name: 'Syndra', title: 'the Dark Sovereign', tags: ['Mage'] },
    { id: 'Thresh', name: 'Thresh', title: 'the Chain Warden', tags: ['Support', 'Tank'] },
    { id: 'Vi', name: 'Vi', title: 'the Piltover Enforcer', tags: ['Fighter', 'Assassin'] },
    { id: 'Viego', name: 'Viego', title: 'The Ruined King', tags: ['Fighter', 'Assassin'] },
    { id: 'Yasuo', name: 'Yasuo', title: 'the Unforgiven', tags: ['Fighter', 'Assassin'] },
    { id: 'Zed', name: 'Zed', title: 'the Master of Shadows', tags: ['Assassin'] }
  ];
})();
