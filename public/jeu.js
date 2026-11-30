"use strict";
const API_URL = "/tasks";

async function chargerTaches() {
  try {
    const reponse = await fetch(API_URL);
    const taches = await reponse.json();
    return taches.filter((t) => !t.done);
  } catch (err) {
    return [];
  }
}

 
class MenuScene extends Phaser.Scene {
  constructor() {
    super("menu");
  }
 
  create() {
    const { width, height } = this.scale;
    this.add.text(width / 2, height / 2 - 30, "Task Catcher", {
      fontSize: "40px", color: "#F97316", fontStyle: "bold",
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 30, "Espace ou clic pour jouer", {
      fontSize: "18px", color: "#FFFFFF",
    }).setOrigin(0.5);
  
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
    this.vies = 3;

    this.taches = [{ id: null, title: "Tâche" }];
    chargerTaches().then((taches) => {
      if (taches.length > 0) this.taches = taches;
    });

 
    // Le panier : un rectangle avec un corps physique
    this.panier = this.add.rectangle(400, 420, 120, 20, 0xf97316);
    this.physics.add.existing(this.panier);
    this.panier.body.setCollideWorldBounds(true);
 
    // Clavier et souris
    this.touches = this.input.keyboard.createCursorKeys();
    this.input.on("pointermove", (pointeur) => {
      this.panier.x = Phaser.Math.Clamp(pointeur.x, 60, this.scale.width - 60);
    });

    this.cartes = this.physics.add.group();
      this.time.addEvent({
        delay: 1200, loop: true,
        callback: this.lancerCarte, callbackScope: this,
    });
      
  }

  lancerCarte() {
    const tache = Phaser.Utils.Array.GetRandom(this.taches);
    const x = Phaser.Math.Between(20, this.scale.width - 180);
    const carte = this.add.text(x, -30, tache.title, {
      fontSize: "16px", color: "#18181B", backgroundColor: "#FFF7ED",
      padding: { x: 10, y: 6 },
    });
    carte.setData("tache", tache);
    this.cartes.add(carte);
    carte.body.setVelocityY(120 + this.score * 10);
  }

 
  update() {
    const vitesse = 450;
    if (this.touches.left.isDown) this.panier.body.setVelocityX(-vitesse);
    else if (this.touches.right.isDown) this.panier.body.setVelocityX(vitesse);
    else this.panier.body.setVelocityX(0);
  }
}
 
// Toujours en fin de fichier, après les classes
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 450,
  parent: "jeu",
  backgroundColor: "#18181B",
  physics: { default: "arcade", arcade: { debug: true } },
  scene: [MenuScene],
  scene: [MenuScene, JeuScene],
};
 
new Phaser.Game(config);