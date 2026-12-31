<div align="center">

<a href="https://yupbash.vip"><img src="assets/og-image.jpg" alt="BASH en lettres de glace dans une vallée enneigée, la nuit" width="100%"></a>

# BASH

**Un gars random qui aime construire ce qu'il aime.**

[**yupbash.vip**](https://yupbash.vip) &nbsp; [TikTok](https://www.tiktok.com/@yupbash) &nbsp; [Instagram](https://www.instagram.com/yupbash) &nbsp; [Discord](https://discordapp.com/users/852685497108267019)

</div>

## Le site

Une carte mémoire de vieille console, posée dans une vallée sous la neige. Appuie sur start, choisis un fichier, il s'ouvre.
Pas de template, pas de framework, pas de build : du HTML, du CSS et du JavaScript écrits à la main.

<table>
<tr>
<td width="50%"><img src="docs/readme/card.jpg" alt="La carte mémoire et ses fichiers en 3D"></td>
<td width="50%"><img src="docs/readme/setup.jpg" alt="Le PC ouvert, avec la carte graphique allumée"></td>
</tr>
<tr>
<td><b>Slot 1</b> : moi, mon setup, mon GitHub, mes réseaux. Chaque fichier est un objet 3D qu'on peut faire tourner.</td>
<td><b>Setup</b> : passe sur une pièce, elle s'allume dans le PC.</td>
</tr>
<tr>
<td><img src="docs/readme/drop-in.jpg" alt="Une planche en plein grab au-dessus de la piste"></td>
<td><img src="docs/readme/day.jpg" alt="La même vallée en plein jour"></td>
</tr>
<tr>
<td><b>Slot 2, Drop in</b> : une descente en snowboard avec 24 figures à collectionner.</td>
<td><b>La vallée suit l'heure belge</b> : aube, jour, coucher de soleil, nuit.</td>
</tr>
<tr>
<td><img src="docs/readme/slope.jpg" alt="L'atelier : une piste enneigée avec des tremplins, et les objets à poser"></td>
<td><img src="docs/readme/save.jpg" alt="La sauvegarde, avec ses cinquante blocs"></td>
</tr>
<tr>
<td><b>My slope</b> : pose sapins, rails et tremplins sur la montagne, descends ta piste, envoie-la par un lien.</td>
<td><b>Save file</b> : 50 choses à trouver sur le site. Certaines apprennent un cheat code. À 100 %, BASH change.</td>
</tr>
</table>

Slot 2 contient aussi **My board**, où tu dessines ta planche en pixels avant de descendre avec (10 modèles, dont 6 à débloquer avec des figures) ou de l'envoyer à quelqu'un par un simple lien, les **cheat codes** que tu as gagnés dans le Save file, un démineur, et un fichier abîmé que personne n'a réussi à réparer.

Sur l'écran titre, un clic lance une boule de neige. Trois sur la même lettre et elle tombe. C'est aussi là que se tapent les cheat codes, avec les flèches ou en glissant le doigt.

### Drop in, les commandes

| | Clavier | Téléphone |
|---|---|---|
| Tourner | Gauche, droite | Garder le doigt d'un côté, plus près du bord pour tourner plus fort |
| Sauter | Espace | Swipe vers le haut |
| Rotation (en l'air) | Gauche, droite | Appuyer d'un côté, ou glisser le pouce resté posé |
| Salto (en l'air) | Haut, bas | Swipe vers le haut ou le bas |
| Grab (en l'air) | Garder Espace, puis une flèche | Ajouter un doigt et le glisser |
| Rail | Monter dessus, puis les flèches | Garder un côté ou swipe vers le bas |

À partir de 150 m, une avalanche te suit : les figures la repoussent, traîner la rapproche. Les figures enchaînées se multiplient jusqu'à x5. Après une chute, « Race my ghost » relance la même piste avec ta meilleure descente devant toi. Le record, le fantôme et le carnet de figures restent dans ton navigateur.

### My slope, les commandes

| | Clavier et souris | Téléphone |
|---|---|---|
| Choisir un objet | Clic, ou les touches 1 à 7 | Toucher |
| Poser, ou enlever ce qui est là | Clic, ou flèches puis Entrée | Toucher la neige ou l'objet |
| Avancer sur la piste | Molette, glisser, ou la carte | Glisser, ou la carte |

La piste fait 300 m et accepte 120 objets. Elle tient entièrement dans le lien, à deux octets par objet : rien n'est envoyé à un serveur.

<details>
<summary>Spoiler : ce qu'il y a dans le fichier abîmé</summary>

<br>

<img src="docs/readme/cases.jpg" alt="BASH Addiction, le simulateur de caisses" width="100%">

**BASH Addiction** (`/cases/`), un simulateur de caisses CS2 dans la même vallée : 94 caisses en 3D, vraies probabilités, trade-ups, battles contre un bot, mines et clicker.
Aucune vraie monnaie, aucun compte, aucun serveur : tout est sauvegardé dans le navigateur.

</details>

## Sous le capot

- **100 % statique**, hébergé sur GitHub Pages. Une Content-Security-Policy sur chaque page, aucune donnée envoyée.
- **Une seule image WebGL**, calculée en basse résolution puis agrandie : sommets calés sur la grille de pixels, couleurs 15 bits et tramage, comme sur les consoles de l'époque.
- **Tous les modèles 3D sont du code** (`assets/js/models.js`) : aucun fichier 3D, aucune texture.
- **Le texte est dans la page** : sans WebGL ou sans JavaScript, le site reste lisible.
- **Clavier, souris et doigt**, animations coupées si le système le demande, sons coupés par défaut.

```
index.html              l'accueil, et le texte de chaque fichier de la carte
404.html                la page d'erreur
cases/                  le simulateur (page et données)
faq/, socials/          anciennes adresses, redirigées vers l'accueil
assets/css/base.css     couleurs, police, fenêtres, boutons (toutes les pages)
assets/css/*.css        une feuille par page
assets/js/models.js     les objets 3D
assets/js/home.js       le menu, la vallée, la descente, la planche, la piste, la sauvegarde, le démineur
assets/js/cases.js      le simulateur : les règles, puis les écrans
assets/js/crates.js     les caisses et les objets 3D du simulateur
assets/js/scene.js      l'image WebGL du simulateur
assets/videos/          la liste du fichier Videos (vide pour l'instant)
tools/                  add-video.py, render-assets.cjs (non publiés)
tests/                  les tests (non publiés)
```

## Modifier le site

**Changer un texte** : dans `index.html`, sous `<div id="plain">`.

**Ajouter une vidéo TikTok** :

```bash
python3 tools/add-video.py https://www.tiktok.com/@yupbash/video/1234567890
```

**Voir le site sur son ordinateur** :

```bash
python3 -m http.server 8000
```

**Lancer les tests** (il faut Node, Chrome et `npm install -g playwright-core`) :

```bash
NODE_PATH="$(npm root -g)" node --test "tests/*.test.cjs"
```

**Refaire les images** (partage, fonds, icônes en pixels) :

```bash
NODE_PATH="$(npm root -g)" node tools/render-assets.cjs
```

Chaque envoi sur `main` met le site en ligne en une à deux minutes.
