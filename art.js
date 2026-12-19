// Each cell is an editable pixel. Dots in the sprite stamps leave the layer below intact.
export const palettes = [
  ['PICO-8', '000000 1D2B53 7E2553 008751 AB5236 5F574F C2C3C7 FFF1E8 FF004D FFA300 FFEC27 00E436 29ADFF 83769C FF77A8 FFCCAA'],
  ['GameBoy 复古绿', '0F380F 306230 8BAC0F 9BBC0F 153832 386A47 88B85B D8ED87 1A2B23 4C6242 8C9F59 CAD475 3B5538 77A467 B2D898 E2F6CF'],
  ['国风青绿', '12373A 155553 207C73 35A28C 72C9AC A4E2C6 D6ECCC FCF2D4 193553 316389 438EA4 81C3C7 DB6550 F29A68 EEC56A FFE7A3'],
  ['马卡龙甜品', '574469 9575A8 D3B4F3 F6C0D6 FF96AA F9907F FFCC93 FFF5C8 6E91CA 96CFF3 BAE7FA 97E0D0 A8ECA6 DEF2B1 FFE2DA FFFFF3'],
  ['赛博霓虹', '110D28 2E1761 52289F 8F43F7 D552FF FF1B9D FF4788 FFC5F9 1047E7 068EFF 23E4FF 00FFC6 53FA6D E1FF24 FFA61E FFFFFF']
].map(([name, colors]) => ({ name, colors: colors.split(' ').map(hex => '#' + hex) }));

function sprite(ink, n) {
  const pixels = Array(n * n).fill(null);
  function dot(x, y, c) {
    if (x >= 0 && y >= 0 && x < n && y < n && c !== '.') {
      pixels[y * n + x] = '#' + ink[c];
    }
  }
  function stamp(x, y, rows, flip = false) {
    rows.trim().split(/\s+/).forEach((row, j) => {
      for (let i = 0; i < row.length; i++) dot(x + (flip ? row.length - 1 - i : i), y + j, row[i]);
    });
  }
  function star(x, y, tiny = false) {
    if (tiny) stamp(x - 1, y - 1, '.g. gyg .g.');
    else stamp(x - 2, y - 2, '..g.. ..y.. gywyg ..y.. ..g..');
  }
  return { pixels, stamp, star };
}

function cat(i, n) {
  const kit = sprite({
    k:'412239', u:'8D4346', o:'FC8B32', a:'FFBA51', h:'FFDB8D', r:'E55921',
    w:'FFF9ED', c:'FFDCCA', l:'E9AFAB', p:'FF8C9C', b:'FF5976', m:'F63559',
    d:'BD244D', g:'FF9021', y:'FFDA32', s:'B5A2E0', e:'F4BC86'
  }, n);
  if (n < 32) return smallCat(i, n, kit);
  const {pixels, stamp, star} = kit;
  const bounce = [0, -1, 0, 0][i];
  stamp(4, 28, '...ssssssssssssssss... .ssssssssssssssssssss.');
  // Curled striped tail, hind legs and cream bib
  stamp(1, i === 3 ? 18 : 19, `
    .kkk......
    kwhak.....
    khaok.....
    koork.....
    kaahkk....
    .kaooakkk.
    ..kroahhak
    ...kkrooar
    .....kkkkk
  `);
  stamp(7, 18, `
    ...kkkkkkkkkkk....
    ..koaaaaaaaaaok...
    ..kaaaaaaaaaaok...
    .koahwwwwwwhaook..
    .kahwwwwwwwwhark..
    kohwwwwwwwwwwhaok.
    kahwwwwwwwwwwhaok.
    koahwwwwwwwwhaork.
    .kroccwwwwccorrk..
    .kwwwckccckwwwck..
    .kccwckkkkccwclk..
    ..kkkk....kkkkk...
  `);
  stamp(7, 20, `
    ..kk....
    .kaakk..
    .koahwk.
    .kowwwk.
    ..kccck.
    ...kkk..
  `);
  // Scarf and brass bell
  stamp(8, 17 + bounce, `
    ..kkkkkkkkkkkkk..
    .kmmmmmmmmmmmbmk.
    .kdbbmmmmmmmmmmdk
    ..kmmmkkkkmmmkkk.
    ...kkkyyygkkk....
    .....kywygk......
    .....kgykgk......
    ......kkkkk......
  `);
  // Both ears, orange tabby markings and white muzzle
  stamp(4, 4 + bounce, `
    ..kkk...........kkk..
    .kahokk.......kkohak.
    .kahhokkkkkkkkohhaak.
    .kopphkahaaahakhppok.
    .kapppkaoraorakpppak.
    .kahpaahorahrhaaphak.
    .kahaaahhwwwhhaaahak.
    koahhhhawwwwwahhhhaok
    kahhwwwwwwwwwwwwwhhak
    khwwwwwwwwwwwwwwwwwhk
    kwwwwwwwwwwwwwwwwwwwk
    kwwwwwwwwwwwwwwwwwwwk
    .kcwwwwwwwwwwwwwwwck.
    .kkcwwwwwwwwwwwwwckk.
    ...kkcccwwwwwcccckk..
    .....kkkkkkkkkkkk....
  `);
  const blink = i === 2;
  for (const x of [7, 18]) {
    stamp(x, 12 + bounce, blink ? '.... .kk. k..k' : '.kk. kwkk kkkk .uu.');
  }
  stamp(6, 16 + bounce, 'ppp...........ppp');
  stamp(12, 14 + bounce, blink ? '..b.. k.k.k .kbk. ..k..' : '..b.. k.k.k .k.k.');
  stamp(2, 14 + bounce, 'ukk ... .uk');
  stamp(23, 14 + bounce, '.kkk ... kk..');
  // Front paw alternates between an outward wave and a high-five
  const high = i === 1 || i === 3;
  stamp(high ? 21 : 22, (high ? 13 : 15) + bounce, `
    ..kkkk...
    .kwwwwkk.
    kwpwpwwwk
    kwwwwwpwk
    kwwppwwwk
    .kwpppcck
    .kwwwcck.
    .kwhhak..
    khaaok...
    koork....
    .kkk.....
  `);
  if (high) stamp(21, 21 + bounce, 'kaok kook .kk.');
  stamp(24, 2 + [0,-1,0,1][i], `
    .mm.mm.
    mbbmbbm
    mwbbbbm
    .mbbbm.
    ..mbm..
    ...m...
  `);
  star(2, 8, true);
  star(28, 27, i === 3);
  star(14, 2, i !== 3);
  return pixels;
}

function knight(i, n) {
  const kit = sprite({
    k:'201936', u:'392F62', v:'554C96', l:'867CDC', h:'C4C5FC', w:'FFF7DC',
    g:'FF8C30', y:'FFDA4A', p:'FF6777', r:'EC3359', d:'9D284E', c:'57E9FA', t:'118CCC'
  }, n);
  if (n < 32) return smallKnight(i, n, kit);
  const {pixels, stamp, star} = kit;
  const lift = [0,1,0,-1][i];
  stamp(5, 28, '....llllllllllllllll.... ..llllllllllllllllllll..');
  // Wind-blown cape and boots
  stamp(8, 16, `
    ...kkkkkkkkkkkk....
    ..krrrrrrrrrrrrkk..
    ..krrrddddddrrrprk.
    .krrddddddddddrrpk.
    .krdkvvvvvvvukddrrk
    krdkuhhhhhhvvukdrrk
    kddkuygggggguukdddk
    kdkkuukkukkuukkddrk
    kdkvhlvkukvhlvukdrk
    kkkuuvuk.kuuvukkddk
    .khhllvk.klhhllk.kk
    .kvvvvuk.kuvvvuk...
    .kkkkkkk.kkkkkkk...
  `);
  // Helmet plume
  stamp(13, 2 + lift, `
    ......kkkkkkk..
    ....kkpppppprk.
    ...kppwrrdddrk.
    ..krprddkkkdrk.
    ..krddkk....kkk
    .krrdk......krk
    .kddk........k.
  `);
  stamp(7, 6 + lift, `
    ......kkkkkkk....
    ....kkhhwhhhvkk..
    ...klhhwlllvvvlk.
    ..klhhwlllvvuvvk.
    .klhhwlllvvvuvvlk
    .khwllllvvvvuuvlk
    kyyggggggggggggyk
    kgylhhhlllvvuvukhk
    .klkkkkkkkkkkkuvlk
    .kukcckkkcckkkulvk
    .kukwtkkkwtkkkuvuk
    .kvkkkkkkkkkkkukk.
    ..khlvklvklvkuvk..
    ...kvlkuvkuvukk...
    ....kkkkkkkkk.....
    ...krprrrrrddk....
    ....kkkgygkkk.....
  `);
  // Sword
  stamp(1, 7 + lift, `
    ..k......
    .kwk.....
    kwchk....
    kwchk....
    kwchk....
    khctk....
    khctk....
    khctk....
    khctk....
    khctk....
    khctk....
    .klk...kk
    kyygyykyk
    .kkgkkhhk
    ..krkllvk
    ..kkkkuk.
    ..kyk....
    ..kkk....
  `);
  // Bordered kite shield with a gem
  stamp(18, 16 + lift, `
    .....kk......
    ...kkyykk....
    .kkyyggyykk..
    kyygccccgyyk.
    kgghcttcvhgk.
    kygvtwwtvugk.
    .kgvcttcvugk.
    .kygvcctugk..
    ..kygvvugyk..
    ...kygggyk...
    ....kygyk....
    .....kkk.....
  `);
  if (i === 2) stamp(2, 12, '..w www w..');
  star(5, 4, i % 2 === 0);
  star(28, 11, i % 2 === 1);
  return pixels;
}

function cyber(i, n) {
  const kit = sprite({
    k:'211547', u:'472382', v:'7143EA', l:'9A7BFF', h:'DEC6FF', w:'FCF9FF',
    g:'FF418D', y:'FF9AE0', c:'33F9EB', t:'069ECA', a:'302465', b:'A6FFFF'
  }, n);
  if (n < 32) return smallCyber(i, n, kit);
  const {pixels, stamp, star} = kit;
  const y = [5,4,5,6][i];
  stamp(7, 29, '...hhhhhhhhhhhh... .hhhhhhhhhhhhhhhh.');
  // Antenna and shell
  stamp(14, y - 4, '.kkk. kygwk kgggk .kkk. ..k..');
  stamp(3, y, `
    .......kkkkkkkkkkkk.......
    .....kkhhwwwwhhhlhlkk.....
    ...kkhwwhhhhhhllllllvkk...
    ..klwhhhlllllllllllvvvvk..
    .klhhllvvvvvvvvvvvvvuvvlk.
    .khllvkkkkkkkkkkkkkkuuvlk.
    klhlvkuuaaaaaaaaaaaakuvvlk
    klhlkuaaakkkkkkkkkkkakuvlk
    khlvkakkkkkkkkkkkkkkkkuuvk
    khlvkakkkkkkkkkkkkkkkkuuvk
    khlvkakkkkkkkkkkkkkkkkuuvk
    kllvkakkkkkkkkkkkkkkkkuuvk
    kllvkakkkkkkkkkkkkkkkkuuvk
    klvvkakkkkkkkkkkkkkkkkuuvk
    klvvkukkkkkkkkkkkkkkkkuuvk
    klvvvkuaakkkkkkkkkkuukuuvk
    .klvvvkkkuuuaaaaaukkkuuvk.
    .klvvvvvvkkkkkkkkkuuuuvvk.
    ..kkvvvllllvvvvvvvvvvvkk..
    ....kkvvvuuuuuuuuuuvkk....
    ......kkkkkkkkkkkkkk......
  `);
  for (const x of [1, 26]) {
    stamp(x, y + 7, `
      .kkk.
      kgyyk
      kyggk
      kwgvk
      kygvk
      kggvk
      .kkk.
    `, x > 10);
  }
  stamp(9, y + 8, '.... .cc. cbbc c..c');
  stamp(19, y + 8, i === 1 || i === 2 ? 't... .ct. ..bc .ct.' : '.... .cc. cbbc c..c');
  stamp(13, y + 12, i === 2 ? 'c...c .ccc.' : 'c...c cgggc .cyc.');
  stamp(8, y + 13, 'ggg..........ggg');
  stamp(15, y + 18, 'cccc');
  star(28, 4, i !== 0);
  star(4, 26, i === 0);
  star(28, 26, i !== 2);
  stamp(3, 2, '.c. cbc .c.');
  return pixels;
}

function koi(i, n) {
  const kit = sprite({
    k:'702332', r:'EF3225', d:'B92324', m:'FF6651', g:'FF9F1B', y:'FFDF45',
    w:'FFFAE5', c:'FFDEC0', h:'FFB591', p:'FF807D', b:'2C1831', t:'36B8D4', l:'96E9EC'
  }, n);
  if (n < 32) return smallKoi(i, n, kit);
  const {pixels, stamp, star} = kit;
  const lift = [0, -1, 0, 1][i];
  // Fan tail
  stamp(18, 2 + lift, `
    ...kk........
    ..kwck....kk.
    ..kwwck..kwk.
    ..kcmrkkkwck.
    ...kmrmkwwck.
    ...kmrrrmrk..
    ....krrmrk...
    ....kwcmrk...
    .....kwcrk...
    .....kwwck...
    ....kwwck....
  `);
  stamp(7, 6, `
    .......kkk.........
    .....kkwhckk.......
    ....kwwcrmrk..kkkk.
    ...kwcmrrmrkkkwcck.
    ...kcmrrrkkwwwwwck.
    ....kkkkwwwwwrmmck.
    ...kkwwwwccwrrrmrk.
    ..kwwwwccrrrccrrk..
    .kwmmmwcrrrrcccrk..
    kwmrrrmwcrrccchk...
    kmrrrrrmwwwwchk....
    krrrrrrrmwwhkk.....
    kmrrrmmrrwck.......
    .kmmmmrrrck........
    ..kddrrckk.........
    ...kkkkk...........
  `);
  // Fin and face
  stamp(15, 18 + lift, `
    ....kkkkkkk.
    ..kkmmwwwwwk
    .krrrmccwwck
    .krrrmmmcck.
    ..kdrrrrkk..
    ....kkkk....
  `);
  stamp(4, 13, `
    .....kkkkkkk.....
    ...kkmmyyrrmkk...
    ..kwmrgwwgrrmck..
    .kwcmrgwwgrrmcck.
    .kwwwmryyrrmwwwk.
    kwwwwwwmmwwwwwwck
    kwbbwwwwwwwwbbwck
    kbwbbwwwwwwbwbbck
    kcbbbwwwwwwbbbcck
    .kwbwwwwwwwwbwck.
    .kcppwwwwwwwpphk.
    ..kccwmrrrmwchk..
    ...kkcrppprhkk...
    .....krrrrrk.....
    ......kkkkk......
  `);
  stamp(2, 24, 'g....ggg...ggg....g .gggg.........gggg.');
  stamp(20, 25, '.ggg. gyyyg gywyg gyyyg .ggg.');
  star(6, 6, i === 1);
  star(28, 15, i === 3);
  stamp(13, i === 2 ? 1 : 2, '.tt. twlt .tt.');
  stamp(2, 11 + lift, 'tl lt');
  stamp(27, 22 - lift, 'lt tl');
  return pixels;
}

// Hand-redrawn miniatures retain outlines and expressions on the smaller grids.
function smallCat(i, n, {pixels, stamp, star}) {
  const high = i % 2, blink = i === 2;
  if (n === 16) {
    stamp(0, 9, '.k.. kwk. kok. .kak ..kk');
    stamp(3, 8, `
      ..kkkkkk...
      .kommmmk...
      kawkyykak..
      kcwkgkwok..
      kowwwwcak..
      .kcckkcck..
      .kkk..kkk..
    `);
    stamp(2, 2, `
      .kk.....kk.
      .kakk.kkak.
      .kpakkkapk.
      .kahorohak.
      kahhawahhak
      khwwwwwwwhk
      kwwwwwwwwwk
      .kpwwwwwpk.
      ..kkkkkkk..
    `);
    stamp(4, 7, blink ? '.k...k. k.k.k.k' : '.k...k. .k...k.');
    stamp(6, 8, '.u. k.k');
    stamp(11, 8-high, '.kk. kwwk kppk .kwk kak. kk..');
    stamp(12, i === 1 ? 0 : 1, 'm.m mbm .m.');
    star(1,4,true);
    if (i !== 3) star(14,13,true);
  } else {
    stamp(5, 21, '.sssssssssssss. sssssssssssssss');
    stamp(1, i === 3 ? 13 : 14, '.kk.... khak... kook... kahkk.. .koahkk ..kroak ...kkkk');
    stamp(5, 12, `
      ...kkkkkkkkk...
      ..kaaaaaaaak...
      ..kawwwwwaak...
      .kawwwwwwwaok..
      .kawwkykwwaok..
      kkaawwwwwwhak..
      kwwcwwwwwwwok..
      .kkcwwwwwwck...
      .kccckkkccck...
      .kkkk...kkkk...
    `);
    stamp(6, 13, '.kkkkkkkkkk. kmbmmmmmmbmk .kkkkyykkkk. ....kwygk... ....kgggk... .....kkk....');
    stamp(3, 3, `
      ..kk.........kk..
      .khaokk...kkahak.
      .kpakkkkkkkkapak.
      .kppahororohappk.
      .kaahhoaaaohhaak.
      kahhaawwwwwaahhak
      khwwwwwwwwwwwwwhk
      kwwwwwwwwwwwwwwwk
      kwwwwwwwwwwwwwwwk
      .kpwwwwwwwwwwwpk.
      .kkcwwwwwwwwwckk.
      ...kkccccccckk...
      .....kkkkkkk.....
    `);
    for (const x of [6,13]) stamp(x,9,blink ? '... .k. k.k' : '.kk kwk kkk');
    stamp(5,12,'pp.........pp');
    stamp(9,11,'..b.. k.k.k .k.k.');
    stamp(2,10,'kk ... .kk');
    stamp(16+Number(!high),11-2*high,'.kkk.. kwwwkk kwppwk kwwwwk .kcck. .kak.. kak... kk....');
    if (high) stamp(16,16,'kok kk.');
    stamp(18,2-high,'bb.bb bmbmb .bbb. ..b..');
    star(2,5,true);
    star(21,20,i !== 2);
    star(10,1,true);
  }
  return pixels;
}

function smallKnight(i, n, {pixels, stamp, star}) {
  const lift = [0,1,0,-1][i];
  if (n === 16) {
    stamp(4,9,'.kkkkkkk. krrrdrrrk klvyyvlkk kkuukkukk khvk.klvk kkkk.kkkk');
    stamp(8,1+lift,'.kkkkk. kprrrrk krkk.kr');
    stamp(4,3+lift,`
      ...kkkk...
      .kkwhlvkk.
      khhlllvvvk
      kyygggggyk
      klkkkkkkvk
      kvkckckkuk
      .khvlvlvk.
      ..kkkkkk..
      .krrrddkk.
    `);
    stamp(0,4+lift,'.k.. kwk. kwk. kck. kck. kck. yyyk .klk .yk.');
    stamp(10,8+lift,'..kk.. .kyyk. kyccyk kgtcyk .kygk. ..kk..');
    if (i === 2) stamp(1,7,'w w');
    star(3,2,true);
  } else {
    stamp(5,21,'.lllllllllllll. lllllllllllllll');
    stamp(5,12,'..kkkkkkkkk.. .krrrrrrrrrkk .krdddddddrrk krkvvvvvvukrk kdkllvyyvukdk kdkvvvgvvukdk kkkkuukkukkkk .khlvvkklhlvk .klvvuk.kuvvk .kkkkkk.kkkkk');
    stamp(10,1+lift,'...kkkkkk. .kkpprrrrk kpppddkkrk krddk...kk kdk.......');
    stamp(5,5+lift,`
      ....kkkkkkk...
      ..kkhhwlllvkk.
      .klhwhlllvvvlk
      .khlllvvuvuvvk
      kyyyggggggggyk
      klhllllllllvvk
      .klkkkkkkkkvvk
      .kvkcwkkcwkuuk
      .kvkctkkctkukk
      .kvlkkkkkkvlk.
      ..klvklvkluk..
      ...kkkkkkkk...
      ..krprrrrddk..
    `);
    stamp(1,5+lift,'.k... kwk.. kwck. kwck. khck. khck. khck. khck. khck. kyyyk .kkkhlk ..kkvvk ..yk..');
    stamp(13,12+lift,'....kk... ..kkyykk. .kygccgyk kygtcctgk kygcwwcgk .kytccugk .kgytugk. ..kyggyk. ...kyyk.. ....kk...');
    if (i === 2) stamp(2,10,'.w ww');
    star(4,3,i === 1);
    star(21,8,true);
  }
  return pixels;
}

function smallCyber(i, n, {pixels, stamp, star}) {
  const y = [0,-1,0,1][i];
  if (n === 16) {
    stamp(3,14,'.hhhhhhhh.');
    stamp(0,1+y,`
      .......gg.......
      .......yk.......
      ....kkkkkkkk....
      ..kkhwllllvvkk..
      .khhvvvvvvvvvvk.
      .klkkkkkkkkkkvk.
      kykkaaaaaaaakkgk
      kgukkkkkkkkkkugk
      kgukkkkkkkkkkugk
      .klkkkkkkkkkkvk.
      .kvvvvvccvvvvuk.
      ..kkuuvvvvuukk..
      ....kkkkkkkk....
    `);
    stamp(4,7+y,'.c. c.c');
    stamp(9,7+y,i === 1 ? 'c.. .c.' : '.c. cbc');
    stamp(6,9+y,'c..c .cc.');
    stamp(3,9+y,'g........g');
    if (i === 2) stamp(7,9+y,'gg');
    star(2,2,true);
    star(13,13,true);
  } else {
    stamp(5,22,'hhhhhhhhhhhhhh');
    stamp(1,2+y,`
      .........kyk..........
      .........kgk..........
      ......kkkkkkkkkk......
      ....kkhwwwllllvvkk....
      ...khhhlllllvvvvvvk...
      ..khllvvvvvvvvvvvvuk..
      .klvvkkkkkkkkkkkkvvuk.
      .klvkaaaaaaaaaaaakvuk.
      kgykakkkkkkkkkkkkakygk
      kyvkakkkkkkkkkkkkakvgk
      kgykakkkkkkkkkkkkakygk
      kgvkuakkkkkkkkkkakuvgk
      .klvkuakkkkkkkkakvuvk.
      .klvvkkuuaaaauukkvuvk.
      ..klvvvkkkkkkkkvvvuk..
      ...kkvvvvvccvvvuukk...
      .....kkuuuuuuuukk.....
      .......kkkkkkkk.......
    `);
    stamp(6,10+y,'.c. cbc c.c');
    stamp(15,10+y,i === 1 || i === 2 ? 'c.. .bc c..' : '.c. cbc c.c');
    stamp(10,12+y,i === 2 ? 'c..c .cc.' : 'c..c cggc .cc.');
    stamp(6,13+y,'gg........gg');
    star(3,3,true);
    star(21,4,i !== 2);
    star(20,21,true);
  }
  return pixels;
}

function smallKoi(i, n, {pixels, stamp, star}) {
  const lift = [0,-1,0,1][i];
  if (n === 16) {
    stamp(9,1+lift,'kk...k kck.kw .krmrk ..kmk. ..kwk.');
    stamp(4,3,'..kk..... .kwrk..kk .krmkkkck ..kwwrrrk .krrrcck. krmcmck.. kkkhkk...');
    stamp(9,9-lift,'..kk. kkwck krrk. .kk..');
    stamp(2,7,'..kkkkk.. .krmyrmk. kwwwwwcck kbwwwwbwk kbwwwwbwk .kpwwppk. ..kmrmk.. ...kkk...');
    stamp(0,12,'ggg....gggg');
    stamp(11,12,'.g. gyg .g.');
    star(2,4,true);
    stamp(6,i === 2 ? 0 : 1,'tl lt');
  } else {
    stamp(14,1+lift,'.kk.....k .kwk...kw .kcrkkkwk ..kmmrrck ..krmrkk. ...kwwk.. ...kcck..');
    stamp(6,5,`
      ....kkk........
      ..kkwwck....kk.
      .kwcmrrkk.kkck.
      .kmmrrkwwkwcck.
      ..kkkwwwwrrmrk.
      ..kwwwwrrrcck..
      .krrmccrrcchk..
      kmrrrcccmchk...
      krmmrrwwhkk....
      kmrmrrwck......
      .kkrrrkk.......
      ...kkk.........
    `);
    stamp(13,13+lift,'...kkkkk. .kkwwwwck krmccwck. kdrrrck.. .kkkkk...');
    stamp(3,10,`
      ....kkkkk....
      ..kkrryrrkk..
      .kwmrywyrmwk.
      kwwwwrrrwwwwk
      kwkkwwwwwkkwk
      kbwbwwwwwbwbk
      kcbbwwwwwbbck
      .kppwwwwwppk.
      ..kcwmmmwck..
      ...kkrrrkk...
      .....kkk.....
    `);
    stamp(1,18,'g....gg...gg....g .gggg.......gggg.');
    stamp(16,20,'.ggy. gywyg .ggy.');
    star(4,5,i === 2);
    star(21,11,true);
    stamp(10,2,'.t. twt .t.');
    stamp(2,9+lift,'lt tl');
  }
  return pixels;
}

export const templates = [
  ['cat', '可爱小猫', cat, 4],
  ['knight', '像素勇士', knight, 5],
  ['cyber', '赛博表情', cyber, 5],
  ['koi', '招财锦鲤', koi, 4]
].map(([id, name, draw, fps]) => ({
  id, name, size:32, fps,
  versions: Object.fromEntries([16,24,32].map(n => [n,[0,1,2,3].map(i => draw(i,n))])),
  get frames() { return this.versions[this.size]; }
}));
