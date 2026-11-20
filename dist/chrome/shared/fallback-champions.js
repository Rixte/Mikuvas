(() => {
  'use strict';

  const root = (globalThis.HextechCanvas = globalThis.HextechCanvas || {});

  /**
   * Compact offline fallback champion roster used only if Riot Data Dragon CDN
   * cannot be reached (e.g., offline first run or restricted campus firewall).
   * Includes Riot's numeric `key` so CommunityDragon skin/chroma lookup works seamlessly.
   */
  root.FALLBACK_DDRAGON_VERSION = '15.2.1';

  root.FALLBACK_CHAMPIONS = [
    { id: 'Ahri', key: '103', name: 'Ahri', title: 'the Nine-Tailed Fox', tags: ['Mage', 'Assassin'] },
    { id: 'Akali', key: '84', name: 'Akali', title: 'the Rogue Assassin', tags: ['Assassin'] },
    { id: 'Ashe', key: '22', name: 'Ashe', title: 'the Frost Archer', tags: ['Marksman', 'Support'] },
    { id: 'Azir', key: '268', name: 'Azir', title: 'the Emperor of the Sands', tags: ['Mage', 'Marksman'] },
    { id: 'Braum', key: '201', name: 'Braum', title: 'the Heart of the Freljord', tags: ['Support', 'Tank'] },
    { id: 'Caitlyn', key: '51', name: 'Caitlyn', title: 'the Sheriff of Piltover', tags: ['Marksman'] },
    { id: 'Darius', key: '122', name: 'Darius', title: 'the Hand of Noxus', tags: ['Fighter', 'Tank'] },
    { id: 'Ekko', key: '245', name: 'Ekko', title: 'the Boy Who Shattered Time', tags: ['Assassin', 'Fighter'] },
    { id: 'Ezreal', key: '81', name: 'Ezreal', title: 'the Prodigal Explorer', tags: ['Marksman', 'Mage'] },
    { id: 'Garen', key: '86', name: 'Garen', title: 'The Might of Demacia', tags: ['Fighter', 'Tank'] },
    { id: 'Gwen', key: '887', name: 'Gwen', title: 'The Hallowed Seamstress', tags: ['Fighter', 'Assassin'] },
    { id: 'Irelia', key: '39', name: 'Irelia', title: 'the Blade Dancer', tags: ['Fighter', 'Assassin'] },
    { id: 'Jayce', key: '126', name: 'Jayce', title: 'the Defender of Tomorrow', tags: ['Fighter', 'Marksman'] },
    { id: 'Jinx', key: '222', name: 'Jinx', title: 'the Loose Cannon', tags: ['Marksman'] },
    { id: 'Kaisa', key: '145', name: "Kai'Sa", title: 'Daughter of the Void', tags: ['Marksman', 'Mage'] },
    { id: 'Katarina', key: '55', name: 'Katarina', title: 'the Sinister Blade', tags: ['Assassin', 'Mage'] },
    { id: 'Kayn', key: '141', name: 'Kayn', title: 'the Shadow Reaper', tags: ['Fighter', 'Assassin'] },
    { id: 'LeeSin', key: '64', name: 'Lee Sin', title: 'the Blind Monk', tags: ['Fighter', 'Assassin'] },
    { id: 'Leona', key: '89', name: 'Leona', title: 'the Radiant Dawn', tags: ['Tank', 'Support'] },
    { id: 'Lux', key: '99', name: 'Lux', title: 'the Lady of Luminosity', tags: ['Mage', 'Support'] },
    { id: 'MissFortune', key: '21', name: 'Miss Fortune', title: 'the Bounty Hunter', tags: ['Marksman', 'Mage'] },
    { id: 'Morgana', key: '25', name: 'Morgana', title: 'the Fallen', tags: ['Mage', 'Support'] },
    { id: 'Nasus', key: '75', name: 'Nasus', title: 'the Curator of the Sands', tags: ['Fighter', 'Tank'] },
    { id: 'Orianna', key: '61', name: 'Orianna', title: 'the Lady of Clockwork', tags: ['Mage', 'Support'] },
    { id: 'Swain', key: '50', name: 'Swain', title: 'the Noxian Grand General', tags: ['Mage', 'Fighter'] },
    { id: 'Syndra', key: '134', name: 'Syndra', title: 'the Dark Sovereign', tags: ['Mage'] },
    { id: 'Thresh', key: '412', name: 'Thresh', title: 'the Chain Warden', tags: ['Support', 'Tank'] },
    { id: 'Vi', key: '254', name: 'Vi', title: 'the Piltover Enforcer', tags: ['Fighter', 'Assassin'] },
    { id: 'Viego', key: '234', name: 'Viego', title: 'The Ruined King', tags: ['Fighter', 'Assassin'] },
    { id: 'Viktor', key: '112', name: 'Viktor', title: 'the Herald of the Arcane', tags: ['Mage'] },
    { id: 'Yasuo', key: '157', name: 'Yasuo', title: 'the Unforgiven', tags: ['Fighter', 'Assassin'] },
    { id: 'Yone', key: '777', name: 'Yone', title: 'the Unforgotten', tags: ['Assassin', 'Fighter'] },
    { id: 'Zed', key: '238', name: 'Zed', title: 'the Master of Shadows', tags: ['Assassin'] }
  ];
})();
