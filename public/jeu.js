"use strict";
const API_URL = "/tasks";
 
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
};
 
new Phaser.Game(config);