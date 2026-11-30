"use strict";

const STORAGE_KEY = "tape_taupe_best_score";
const DUREE_PARTIE = 30;

const COULEURS = {
  fond: 0x18181b,
  trou: 0x27272a,
  taupe: 0xf97316,      // +1 pt
  taupeOr: 0xfacc15,    // +3 pts
  bombe: 0xef4444,      // -2 pts
};

class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
  }

  create() {
    const { width, height } = this.scale;
    const bestScore = Number(localStorage.getItem(STORAGE_KEY) || 0);

    this.add.text(width / 2, height / 2 - 90, "TAPE-TAUPE-TIPE", {
      fontSize: "48px",
      color: "#16c4f9",
      fontStyle: "bold",
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 20, "Orange : +1 pt   |   Or : +3 pts   |   Rouge : -2 pts", {
        fontSize: "16px", 
        color: "#e2f0ff" 
      }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 25, `Meilleur score : ${bestScore}`, {
      fontSize: "20px",
      color: "#FFFFFF",
    }).setOrigin(0.5);

    const bouton = this.add.text(width / 2, height / 2 + 100, "CLIC POUR JOUER", {
      fontSize: "18px",
      color: "#18181B",
      backgroundColor: "#7816f9",
      padding: { x: 18, y: 10 },
      fontStyle: "bold",
    }).setOrigin(0.5);

    // Animation sur le bouton
    this.tweens.add({
      targets: bouton,
      scale: 1.03,
      duration: 200,
      yoyo: true,
      repeat: -1,
    });

    this.input.keyboard.once("keydown-SPACE", () => this.scene.start("jeu"));
    this.input.once("pointerdown", () => this.scene.start("jeu"));
  }
}


class JeuScene extends Phaser.Scene {
  constructor() {
    super("jeu");
  }

  create() {
    this.score = 0;
    this.tempsRestant = DUREE_PARTIE;
    this.trous = [];

    // HUD (score + chrono)
    this.texteScore = this.add.text(24, 20, "Score : 0", {
      fontSize: "22px",
      color: "#FFFFFF",
      fontStyle: "bold",
    });

    this.texteTemps = this.add.text(this.scale.width - 24, 20, `Temps : ${this.tempsRestant}s`, {
      fontSize: "22px",
      color: "#16c8f9",
      fontStyle: "bold",
    }).setOrigin(1, 0);

    // Création de la grille 3x3 de trous
    const colonnes = 3;
    const lignes = 3;
    const debutX = 220;
    const debutY = 125;
    const espaceX = 180;
    const espaceY = 120;

    for (let l = 0; l < lignes; l++) {
      for (let c = 0; c < colonnes; c++) {
        const x = debutX + c * espaceX;
        const y = debutY + l * espaceY;

        this.add.circle(x, y, 42, COULEURS.trou).setStrokeStyle(3, 0x3f3f46);
        this.trous.push({ x, y, occupe: false });
      }
    }

    // Compte à rebours de 30 secondes
    this.time.addEvent({
      delay: 1000,
      repeat: DUREE_PARTIE - 1,
      callback: () => {
        this.tempsRestant -= 1;
        this.texteTemps.setText(`Temps : ${this.tempsRestant}s`);

        if (this.tempsRestant <= 5) {
          this.texteTemps.setColor("#EF4444");
        }
        if (this.tempsRestant === 0) {
          this.scene.start("fin", { score: this.score });
        }
      },
    });

    // Apparition régulière des cibles
    this.time.addEvent({
      delay: 750,
      loop: true,
      callback: this.faireApparaitreCible,
      callbackScope: this,
    });
  }

  faireApparaitreCible() {
    const trousLibres = this.trous.filter((t) => !t.occupe);
    if (trousLibres.length === 0) return;

    const trou = Phaser.Utils.Array.GetRandom(trousLibres);
    trou.occupe = true;

    // Tirage du type de cible : 70% normale, 15% dorée, 15% bombe
    const tirage = Math.random();
    let type = "normale";
    let couleur = COULEURS.taupe;
    let points = 1;
    let dureeVisible = 1000;

    if (tirage > 0.85) {
      type = "or";
      couleur = COULEURS.taupeOr;
      points = 3;
      dureeVisible = 700; // plus rapide
    } else if (tirage > 0.70) {
      type = "bombe";
      couleur = COULEURS.bombe;
      points = -2;
      dureeVisible = 1100;
    }

    const cible = this.add.circle(trou.x, trou.y, 32, couleur).setScale(0);
    cible.setInteractive({ useHandCursor: true });

    // Tween d'apparition (effet rebond)
    this.tweens.add({
      targets: cible,
      scale: 1,
      duration: 150,
      ease: "Back.easeOut",
    });

    // Timer de disparition si le joueur ne clique pas à temps
    const timerDisparition = this.time.delayedCall(dureeVisible, () => {
      if (!cible.active) return;
      cible.disableInteractive();
      this.tweens.add({
        targets: cible,
        scale: 0,
        duration: 120,
        onComplete: () => {
          cible.destroy();
          trou.occupe = false;
        },
      });
    });

    // Interaction au clic
    cible.once("pointerdown", () => {
      timerDisparition.remove();
      cible.disableInteractive();

      this.score = Math.max(0, this.score + points);
      this.texteScore.setText(`Score : ${this.score}`);

      // Texte flottant (+1, +3, -2)
      const label = points > 0 ? `+${points}` : `${points}`;
      const feedback = this.add.text(trou.x, trou.y - 10, label, {
        fontSize: "22px",
        color: points > 0 ? "#FFFFFF" : "#EF4444",
        fontStyle: "bold",
      }).setOrigin(0.5);

      this.tweens.add({
        targets: feedback,
        y: trou.y - 50,
        alpha: 0,
        duration: 400,
        onComplete: () => feedback.destroy(),
      });

      // Tremblement de caméra sur une bombe
      if (type === "bombe") {
        this.cameras.main.shake(180, 0.012);
      }

      // Tween de disparition au clic
      this.tweens.add({
        targets: cible,
        scale: 1.35,
        alpha: 0,
        duration: 140,
        onComplete: () => {
          cible.destroy();
          trou.occupe = false;
        },
      });
    });
  }
}


class FinScene extends Phaser.Scene {
  constructor() {
    super("fin");
  }

  init(donnees) {
    this.score = donnees.score || 0;
  }

  create() {
    const { width, height } = this.scale;
    const ancienRecord = Number(localStorage.getItem(STORAGE_KEY) || 0);
    const estNouveauRecord = this.score > ancienRecord;
    const meilleurScore = estNouveauRecord ? this.score : ancienRecord;

    if (estNouveauRecord) {
      localStorage.setItem(STORAGE_KEY, String(meilleurScore));
    }

    this.add.text(width / 2, height / 2 - 80, "PARTIE TERMINÉE", {
      fontSize: "40px",
      color: "#f91616",
      fontStyle: "bold",
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 15, `Score : ${this.score}`, {
      fontSize: "28px",
      color: "#FFFFFF",
    }).setOrigin(0.5);

    this.add.text(
      width / 2,
      height / 2 + 30,
      estNouveauRecord ? `Nouveau record : ${meilleurScore} !` : `Meilleur score : ${meilleurScore}`,
      { fontSize: "20px", color: estNouveauRecord ? "#FACC15" : "#CBD5E1" }
    ).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 95, "Espace ou clic pour rejouer", {
      fontSize: "18px",
      color: "#CBD5E1",
    }).setOrigin(0.5);

    this.input.keyboard.once("keydown-SPACE", () => this.scene.start("jeu"));
    this.input.once("pointerdown", () => this.scene.start("jeu"));
  }
}


const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 450,
  parent: "jeu",
  backgroundColor: "#18181B",
  scene: [MenuScene, JeuScene, FinScene],
};

new Phaser.Game(config);