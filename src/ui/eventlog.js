// Turns sim events into the readable lines of the mechanics view ("Alex entered cone -> suspicion 0.4").
const f = (n) => Number(n).toFixed(2);

export function describeEvent(e) {
  switch (e.type) {
    case 'step': case 'bump': return e.type === 'bump' ? 'M2 bump: wall blocks Alex' : null;
    case 'key': return `M3 key ${e.n}/${e.total} collected`;
    case 'exitLocked': return `M4 exit locked (${e.keys}/${e.need} keys)`;
    case 'exitUnlocked': return 'M5 3/3 keys -> exit unlocked';
    case 'win': return `M6 level complete in ${f(e.time)}s, stars ${e.stars}`;
    case 'seen': return `M7 Alex in cone AND light -> suspicion ${f(e.susp)}`;
    case 'unseen': return `M8 Alex left cone/light -> suspicion ${f(e.susp)} (falling)`;
    case 'closeCall': return `close call #${e.count}`;
    case 'state': return `Warden ${e.from} -> ${e.to}${e.sub ? ' (' + e.sub + ')' : ''}`;
    case 'chase': return 'M9 suspicion 1.00 -> CHASE';
    case 'lostSight': return 'M11 lost sight 3s -> SEARCH';
    case 'search': return `M11 searching last seen tile ${e.tx},${e.ty}`;
    case 'patrolResume': return 'Warden resumes patrol';
    case 'caught': return `M10 CAUGHT (${e.reason})`;
    case 'checkSpot': return 'M13 Warden checks the hiding spot';
    case 'hide': return 'M12 Alex hides';
    case 'unhide': return 'M12 Alex leaves hiding spot';
    case 'hideDenied': return `M12 cannot hide: ${e.why}`;
    case 'snuffStart': return 'M14 snuffing torch...';
    case 'snuff': return 'M14 torch snuffed -> dark zone';
    case 'relightStart': return 'M15 Warden relights a torch...';
    case 'relight': return 'M15 torch relit';
    case 'squeak': return 'M17 SQUEAK';
    case 'investigate': return `M17 Warden investigates tile ${e.tx},${e.ty}`;
    case 'chest': return 'M18 chest opened: gold star + note';
    case 'secret': return 'M19 secret stone opens';
    case 'miloHint': return 'M19 Milo sniffs at a loose stone';
    default: return null;
  }
}
