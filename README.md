# SmartMeal — Écosystème LifeStyle

**SmartMeal** est une application web front-end mobile-first, ultra-légère et autonome, conçue pour être compilée en build statique minimaliste puis hébergée directement dans la mémoire flash **LittleFS** d'un microcontrôleur **ESP32** placé derrière votre réfrigérateur.

Intégrée à la plateforme domotique mère **LifeStyle**, la solution combine télémétrie matérielle en temps réel, gestion anti-gaspi de l'inventaire alimentaire et suggestions de recettes adaptatives.

---

## 1. Intégration dans la plateforme LifeStyle

Le module matériel **SmartMeal Node** (basé sur ESP32) communique en local sur le réseau domestique (`http://smartmeal.local` / `192.168.1.45`) tout en restant synchronisé avec le hub central **LifeStyle** :

- **Télémétrie réfrigérateur** : relevé continu de la température interne (sonde étanche DS18B20 / NTC), détection d'ouverture de porte (capteur à effet Hall / contact magnétique) et estimation de la puissance électrique consommée au niveau de la prise intelligente.
- **Anti-gaspillage actif** : suivi automatique des Dates Limites de Consommation (DLC), mise en avant des aliments à consommer sous 3 jours et moteur de correspondance culinaire exploitant en priorité les produits urgents.
- **Mises à jour OTA LifeStyle** : vérification et déploiement *Over-The-Air* du firmware ESP32 et du bundle web statique sans démontage du boîtier derrière l'appareil.

---

## 2. Architecture logicielle & Embarquée (ESP32 + LittleFS)

### Architecture front-end découplée
L'interface est volontairement construite sans bibliothèques lourdes (uniquement **React**, **TypeScript**, **Vite**, **Tailwind CSS** et **Lucide-React**) afin de tenir aisément dans une partition LittleFS de quelques centaines de kilo-octets (avec compression Gzip).

- `src/services/espApi.ts` : couche d'accès aux données centralisée permettant de basculer dynamiquement entre :
  - **Mode Démo / Simulation** (activé par défaut, persistance locale via `localStorage`) pour tester l'application sans matériel.
  - **Mode API ESP32 réelle**, prêt à interroger le serveur web embarqué (`ESPAsyncWebServer`) via REST JSON.
- `src/utils/fridgeLogic.ts` : logique métier pure (calcul de fraîcheur, KPIs, tri par urgence, moteur de matching des recettes anti-gaspi), testée unitairement.

### Contrat d'API REST attendu sur l'ESP32

| Méthode | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Retourne la télémétrie capteurs (température, porte, watts), l'occupation LittleFS et la version firmware. |
| `GET` | `/api/items` | Liste l'inventaire des produits enregistrés dans le frigo (`items.json` sur LittleFS). |
| `POST` | `/api/items` | Ajoute un nouveau produit (`name`, `zone`, `category`, `quantity`, `expirationDate`). |
| `POST` | `/api/items/batch` | Enregistre un lot complet d'articles issus du tunnel Ticket de caisse (OCR). |
| `PATCH` | `/api/items/:id` | Met à jour la quantité d'un produit existant. |
| `DELETE` | `/api/items/:id` | Supprime un produit de l'inventaire. |
| `POST` | `/api/ota/check` | Interroge le serveur central LifeStyle pour vérifier la disponibilité d'une mise à jour OTA. |

---

## 3. Développement local & Build statique pour ESP32

### Prérequis
- Node.js 20+
- npm

### Installation et lancement en développement
```bash
npm install
npm run dev
```
L'application est accessible sur `http://localhost:3000`.

### Exécution des tests unitaires
```bash
npx tsx --test src/utils/fridgeLogic.test.ts
```

### Compilation du build statique pour LittleFS
```bash
npm run build
```
Les fichiers statiques générés dans le dossier `dist/` peuvent être directement compressés en `.gz` (HTML, JS, CSS) puis copiés dans le répertoire `data/` de votre projet **PlatformIO** ou **Arduino IDE** avant d'exécuter l'upload vers la partition **LittleFS** de l'ESP32 :

```bash
# Exemple avec PlatformIO :
# 1. Copier le contenu de dist/ dans data/
# 2. Flasher le système de fichiers LittleFS sur l'ESP32
pio run --target uploadfs
```

---

## 4. Fonctionnalités principales

1. **Inventaire (Frigo & Placards)** : vue intérieure meuble cuisine avec étagères distinctes (*Frais & Viandes*, *Produits laitiers & Restes*, *Bac à légumes*, *Conserves & Bocaux*, *Épicerie sèche*), mode édition anti-missclick (`Modifier` / `Terminer`) et bandeau boîtier ESP32 (`Connecté · http://smartmeal.local`, `45 W`, mémoire locale).
2. **Ajouter (Code-barres ou Ticket de caisse)** : ajout unitaire avec gestion `Frigo`/`Placard`, `Longue durée (+3 ans)` ou `Sans date`, et tunnel Ticket de caisse en 2 étapes (tri/signalement des articles non reconnus à LifeStyle + prédiction intelligente des DLC et enregistrement groupé).
3. **Recettes IA** : détection des ingrédients critiques et proposition de 3 recettes adaptées avec pourcentage d'ingrédients disponibles et étapes détaillées.
4. **Boîtier ESP32** : fiche technique (`LS-SM-2026-8842`), occupation mémoire LittleFS, vérification OTA LifeStyle et bascule Démo / API réelle.
