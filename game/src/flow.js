// The app: one object that owns the run, the screen and the current fight, with
// every action a screen can ask for. Views only read it and call its methods.

import { createRun, enterNode, addCard, addRelic, heal, upgradeCard } from './engine/state.js';
import { generateMap } from './engine/map.js';
import { createCombat, playCard, endTurn, livingEnemies, MAX_PLAYS_PER_TURN } from './engine/combat.js';
import { rollEncounter, combatReward, makeShop, buyCard, buyRelic, buyRemoval, applyEventEffect } from './engine/rewards.js';
import { EVENTS, eventById } from './data/events.js';
import { resolveCard } from './data/cards.js';
import { renderApp } from './ui/render.js';
import { SFX, setAmbienceTone } from './audio.js';
import { newSeed } from './rng.js';
import { wait } from './ui/dom.js';
import { centerOf, floatNumber, shake, toast, flyCard, banner, hitStop, shockwave, shatter, lunge, enrageVeil } from './ui/fx.js';
import { statusName } from './data/statuses.js';

function makeApp() {
  const app = {
    run: null,
    screen: 'title',
    combat: null,
    reward: null,
    shop: null,
    event: null,
    eventResult: null,
    end: null,
    overlay: null,
    busy: false,
    selectedIndex: null,
    selectedTarget: null,
    seedInput: '',
    logSeen: 0,
    stats: null,

    refresh() {
      renderApp(this);
    },

    aspect: 'vigilant',

    beginRun(seed = newSeed(), aspect = this.aspect ?? 'vigilant') {
      this.aspect = aspect;
      this.run = createRun(seed, aspect);
      this.screen = 'map';
      this.overlay = null;
      this.combat = null;
      this.reward = null;
      this.end = null;
      this.refresh();
    },

    toTitle() {
      this.run = null;
      this.screen = 'title';
      this.overlay = null;
      this.combat = null;
      this.end = null;
      this.refresh();
    },

    enterNode(node) {
      if (!node) return;
      enterNode(this.run, node);
      if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
        this.beginCombat(node);
      } else if (node.type === 'shop') {
        this.shop = makeShop(this.run);
        this.screen = 'shop';
      } else if (node.type === 'rest') {
        this.restDone = false;
        this.screen = 'rest';
      } else {
        this.event = eventById(this.run.rng.pick(EVENTS).id);
        this.eventResult = null;
        this.screen = 'event';
      }
      this.refresh();
    },

    beginCombat(node) {
      const kind = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'combat';
      const enemies = rollEncounter(this.run, kind);
      this.combat = createCombat(this.run, enemies, kind);
      this.logSeen = 0;
      this.selectedIndex = null;
      this.selectedTarget = null;
      this.screen = 'combat';
      this.run.stats.combats += 1;
      if (kind === 'elite') this.run.stats.elites += 1;
      this.refresh();
      banner(kind === 'boss' ? 'The Hollow Bishop' : kind === 'elite' ? 'Elite' : 'Skirmish');
    },

    canPlay(index) {
      if (!this.combat || this.busy) return false;
      const card = this.combat.player.hand[index];
      if (!card) return false;
      return resolveCard(card).cost <= this.combat.player.energy;
    },

    selectCard(index) {
      if (!this.canPlay(index)) return;
      const next = this.selectedIndex === index ? null : index;
      this.selectedIndex = next;
      const living = this.combat?.enemies.filter((enemy) => enemy.alive) ?? [];
      const def = next !== null ? resolveCard(this.combat.player.hand[next]) : null;
      this.selectedTarget = def?.target === 'enemy' && living.length ? living[0].uid : null;
      SFX.click();
      this.refresh();
    },

    async playCard(index, targetUid = null) {
      if (this.busy || !this.combat) return;
      const c = this.combat;
      const card = c.player.hand[index];
      if (!card || !this.canPlay(index)) return;
      const def = resolveCard(card);
      if (def.target === 'enemy' && !targetUid) {
        const living = livingEnemies(c);
        if (living.length === 0) return;
        targetUid = living[0].uid;
      }
      const cardNode = document.querySelector(`.hand .card[data-index="${index}"]`);
      const targetNode = targetUid ? document.querySelector(`.enemy[data-uid="${targetUid}"]`) : document.querySelector('.combat-arena');
      this.busy = true;
      this.selectedIndex = null;
      const ok = playCard(c, index, targetUid);
      if (!ok) {
        this.busy = false;
        if (c.player.cardsPlayedThisTurn >= MAX_PLAYS_PER_TURN) toast('The turn is spent: end it.');
        return;
      }
      SFX.card();
      setAmbienceTone(def.tone);
      await flyCard(cardNode, centerOf(targetNode));
      this.refresh();
      await this.flushLog();
      this.busy = false;
      if (this.combat && (this.combat.phase === 'player' || this.combat.phase === 'enemy')) this.refresh();
      this.afterCombatChange();
    },

    async endTurn() {
      if (this.busy || !this.combat || this.combat.phase !== 'player') return;
      this.busy = true;
      this.selectedIndex = null;
      endTurn(this.combat);
      SFX.turn();
      this.refresh();
      await this.flushLog();
      this.busy = false;
      if (this.combat && (this.combat.phase === 'player' || this.combat.phase === 'enemy')) this.refresh();
      if (this.combat?.phase === 'player') banner('Your Turn');
      this.afterCombatChange();
    },

    afterCombatChange() {
      if (!this.combat) return;
      if (this.combat.phase === 'won') this.onCombatWon();
      else if (this.combat.phase === 'lost') this.onCombatLost();
    },

    /** Turn the engine's new log lines into numbers, shakes and sounds. */
    async flushLog() {
      const c = this.combat;
      if (!c) return;
      const entries = c.log.slice(this.logSeen);
      this.logSeen = c.log.length;
      let steps = 0;
      for (const entry of entries) {
        if (entry.t === 'damage') {
          const node = entry.who === 'enemy' ? document.querySelector(`.enemy[data-uid="${entry.uid}"]`) : document.querySelector('.player-zone');
          const pos = centerOf(node);
          floatNumber(pos.x, pos.y - 26, `-${entry.amount}`, 'dmg');
          if (entry.who === 'enemy') shake(node, 'hit');
          else shake(document.querySelector('.combat-arena'));
          SFX.hit();
          steps++;
        } else if (entry.t === 'block') {
          const node = entry.who === 'enemy' ? document.querySelector(`.enemy[data-uid="${entry.uid}"]`) : document.querySelector('.player-zone');
          const pos = centerOf(node);
          floatNumber(pos.x, pos.y - 12, `◈ ${entry.amount}`, 'block');
          SFX.block();
          steps++;
        } else if (entry.t === 'blocked') {
          const node = entry.who === 'enemy' ? document.querySelector(`.enemy[data-uid="${entry.uid}"]`) : document.querySelector('.player-zone');
          const pos = centerOf(node);
          floatNumber(pos.x, pos.y - 12, `◈ ${entry.amount}`, 'block');
          shatter(pos.x, pos.y);
          SFX.shatter();
          steps++;
        } else if (entry.t === 'heal') {
          const node = document.querySelector(entry.who === 'enemy' ? `.enemy[data-uid="${entry.uid}"]` : '.player-zone');
          const pos = centerOf(node);
          floatNumber(pos.x, pos.y - 18, `+${entry.amount}`, 'heal');
          SFX.heal();
          steps++;
        } else if (entry.t === 'status') {
          if (entry.amount > 0) {
            const node = entry.who === 'enemy' ? document.querySelector(`.enemy[data-uid="${entry.uid}"]`) : document.querySelector('.player-zone');
            const pos = centerOf(node);
            floatNumber(pos.x + 22, pos.y + 2, statusName(entry.status), entry.status === 'dissonance' ? 'poison' : 'status-float');
            if (entry.status === 'dissonance') SFX.poison();
            else SFX.whisper();
            steps++;
          }
        } else if (entry.t === 'resonance') {
          const pos = centerOf(document.querySelector('.resonance'));
          floatNumber(pos.x, pos.y - 10, '♪', 'res');
          SFX.note(entry.level ?? c.player.resonance);
          steps++;
        } else if (entry.t === 'crescendo') {
          const pos = centerOf(document.querySelector('.combat-arena'));
          shockwave(pos.x, pos.y + 30, entry.tone ?? 'canticle');
          floatNumber(pos.x, pos.y - 40, 'CRESCENDO', 'res');
          shake(document.querySelector('.combat-arena'));
          hitStop(60);
          SFX.crescendo();
          steps++;
        } else if (entry.t === 'enrage') {
          const node = document.querySelector(`.enemy[data-uid="${entry.uid}"]`);
          node?.classList.add('enraged');
          enrageVeil();
          banner('THE BISHOP IS CROWNED IN WRATH');
          shake(document.querySelector('.combat-arena'));
          hitStop(70);
          SFX.boss();
          steps++;
        } else if (entry.t === 'enemyAttack') {
          const node = document.querySelector(`.enemy[data-uid="${entry.uid}"]`);
          if (node) lunge(node);
          steps++;
        } else if (entry.t === 'draw') {
          SFX.draw();
        }
        if (steps >= 14) break;
        if (['damage', 'blocked', 'heal', 'crescendo', 'enrage'].includes(entry.t)) await wait(110);
      }
      if (entries.some((entry) => entry.t === 'win')) SFX.win();
      if (entries.some((entry) => entry.t === 'lose')) SFX.lose();
      await wait(140);
    },

    onCombatWon() {
      const c = this.combat;
      if (!c || c.rewardTaken) return;
      c.rewardTaken = true;
      // The Lamplighter's wounds (and any healing) carry out of the fight.
      this.run.player.hp = Math.max(1, c.player.hp);
      const reward = combatReward(this.run, c.kind);
      this.run.player.gold += reward.gold;
      if (reward.relic) addRelic(this.run, reward.relic.id);
      this.reward = reward;
      this.screen = 'reward';
      if (reward.relic) SFX.relic();
      this.refresh();
    },

    onCombatLost() {
      this.run.player.hp = 0;
      this.end = {
        victory: false,
        seed: this.run.seed,
        aspect: this.run.aspect,
        encore: this.run.encore ?? 0,
        stats: { ...this.run.stats },
      };
      this.screen = 'end';
      this.refresh();
    },

    takeRewardCard(def) {
      if (!this.reward || this.reward.cardTaken) return;
      addCard(this.run, def.id);
      this.reward.cardTaken = true;
      SFX.upgrade();
      this.refresh();
    },

    leaveReward() {
      const wasBoss = this.combat?.kind === 'boss';
      this.reward = null;
      this.combat = null;
      if (wasBoss) {
        this.end = {
          victory: true,
          seed: this.run.seed,
          aspect: this.run.aspect,
          encore: this.run.encore ?? 0,
          encoreAvailable: true,
          stats: { ...this.run.stats, hp: this.run.player.hp, maxHp: this.run.player.maxHp, gold: this.run.player.gold, deck: this.run.player.deck.length },
        };
        this.screen = 'end';
      } else {
        this.screen = 'map';
      }
      this.refresh();
    },

    returnToMap() {
      this.screen = 'map';
      this.shop = null;
      this.event = null;
      this.eventResult = null;
      this.refresh();
    },

    chooseEvent(choice) {
      if (!this.event || this.eventResult) return;
      if (choice.requires?.gold && this.run.player.gold < choice.requires.gold) return;
      const message = applyEventEffect(this.run, choice.effect);
      this.eventResult = { label: choice.label, message: message || 'Nothing happens.' };
      SFX.click();
      this.refresh();
    },

    restHeal() {
      if (this.screen !== 'rest' || this.restDone) return;
      const amount = restHealAmount(this.run);
      heal(this.run, amount);
      this.restDone = true;
      SFX.heal();
      this.refresh();
    },

    restUpgrade() {
      if (this.screen !== 'rest' || this.restDone) return;
      this.openUpgradeOverlay();
    },

    openDeck() {
      this.overlay = { kind: 'deck' };
      SFX.click();
      this.refresh();
    },

    openUpgradeOverlay() {
      this.overlay = { kind: 'upgrade' };
      this.refresh();
    },

    openRemoveOverlay() {
      if (!this.shop) return;
      if (this.run.player.gold < this.shop.removePrice) {
        toast('Not enough gold');
        return;
      }
      this.overlay = { kind: 'remove' };
      this.refresh();
    },

    openPile(pile) {
      if (!this.combat) return;
      this.overlay = { kind: 'pile', pile };
      SFX.click();
      this.refresh();
    },

    togglePause() {
      this.overlay = this.overlay?.kind === 'pause' ? null : { kind: 'pause' };
      SFX.click();
      this.refresh();
    },

    replaySeed() {
      if (!this.run) return;
      this.beginRun(this.run.seed, this.run.aspect);
    },

    claimVictory() {
      if (!this.end) return;
      this.end.encoreAvailable = false;
      this.end.claimed = true;
      SFX.bell();
      this.refresh();
    },

    /** Descend past the Bishop into a harder second act with the same deck. */
    beginEncore() {
      const run = this.run;
      if (!run) return;
      run.encore = (run.encore ?? 0) + 1;
      run.vow = `Encore ${['I', 'II', 'III', 'IV', 'V'][Math.min(4, run.encore - 1)]}`;
      run.map = generateMap(run.rng);
      run.currentNodeId = null;
      run.floor = 0;
      heal(run, Math.round(run.player.maxHp * 0.5));
      run.player.gold += 50;
      this.end = null;
      this.overlay = null;
      this.screen = 'map';
      SFX.bell();
      this.refresh();
    },

    closeOverlay() {
      this.overlay = null;
      this.refresh();
    },

    upgradeFromOverlay(uid) {
      if (!upgradeCard(this.run, uid)) return;
      SFX.upgrade();
      this.overlay = null;
      if (this.screen === 'rest') this.restDone = true;
      this.refresh();
    },

    removeFromOverlay(uid) {
      if (!this.shop) return;
      if (!buyRemoval(this.run, this.shop, uid)) {
        toast('Not enough gold');
        return;
      }
      SFX.coin();
      this.overlay = null;
      this.refresh();
    },

    buyShopCard(entry) {
      if (buyCard(this.run, this.shop, entry)) {
        SFX.coin();
        this.refresh();
      }
    },

    buyShopRelic(entry) {
      if (buyRelic(this.run, this.shop, entry)) {
        SFX.coin();
        this.refresh();
      }
    },

    leaveShop() {
      this.shop = null;
      this.returnToMap();
    },

    // ---- used by the screenshot states and by QA ----
    snapshot() {
      return {
        screen: this.screen,
        seed: this.run?.seed,
        hp: this.run?.player.hp,
        gold: this.run?.player.gold,
        floor: this.run?.floor,
        combat: this.combat ? { phase: this.combat.phase, turn: this.combat.turn, enemies: this.combat.enemies.map((e) => ({ id: e.id, hp: e.hp, alive: e.alive })) } : null,
      };
    },
  };
  return app;
}

export { makeApp };
