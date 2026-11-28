class StateTracker {
  constructor() {
    this.lastState = {};
    this.sequence = 0;
  }

  hasChanged(newState) {
    if (!newState || typeof newState !== 'object') return false;

    const criticalKeys = [
      'runs',
      'wickets',
      'overs',
      'runRate',
      'run_rate',
      'matchStatus',
      'match_status',
      'special_text',
      'specialText',
      'ball_event',
      'ballEvent',
      'batting_team',
      'battingTeam',
      'bowling_team',
      'bowlingTeam',
      'toss'
    ];
    let changed = false;

    for (const key of criticalKeys) {
      if (newState[key] !== undefined && String(newState[key]) !== String(this.lastState[key])) {
        changed = true;
        break;
      }
    }

    if (changed) {
      this.lastState = { ...this.lastState, ...newState };
      this.sequence += 1;
      return true;
    }

    return false;
  }

  getSequence() {
    return this.sequence;
  }

  reset() {
    this.lastState = {};
    this.sequence = 0;
  }
}

module.exports = StateTracker;
