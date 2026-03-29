# PhotoRestore — Application de restauration d'images

Application web open source pour restaurer des photos anciennes ou numérisées.

## Fonctionnalités

| Module | Technique | Description |
|--------|-----------|-------------|
| **Couleurs** | CLAHE · Balance des blancs · Saturation | Corrige les tons fades, la dominante colorée et le contraste |
| **Poussière** | Morphologie + Inpainting TELEA | Détecte et supprime les petites taches sombres ou brillantes |
| **Rayures** | Hough Lines + Inpainting | Détecte et efface les lignes / griffures linéaires |
| **Recadrage** | Contours + Deskew | Supprime les bordures noires/blanches et corrige l'inclinaison |

## Stack open source

- **Python 3.11+**
- **Flask** — serveur web
- **OpenCV** (`opencv-python-headless`) — traitement d'image principal
- **Pillow** — ajustements couleur / luminosité
- **NumPy** — calculs matriciels
- **scikit-image** — utilitaires image complémentaires

## Installation

```bash
# Cloner le dépôt
git clone https://github.com/jim456/test.git
cd test/image-restoration

# Créer un environnement virtuel
python -m venv .venv
source .venv/bin/activate   # Windows : .venv\Scripts\activate

# Installer les dépendances
pip install -r requirements.txt

# Lancer l'application
python app.py
```

Ouvrir **http://localhost:5000** dans votre navigateur.

## Structure du projet

```
image-restoration/
├── app.py                    # Application Flask principale
├── requirements.txt
├── processors/
│   ├── __init__.py
│   ├── color_restoration.py  # Restauration couleurs (CLAHE, balance blancs)
│   ├── dust_removal.py       # Suppression poussière (morphologie + inpainting)
│   ├── scratch_removal.py    # Suppression rayures (Hough + inpainting)
│   └── recrop.py             # Recadrage intelligent (deskew, border removal)
├── templates/
│   └── index.html            # Interface utilisateur
└── static/
    ├── css/style.css
    ├── js/app.js
    ├── uploads/              # Images originales (auto-créé)
    └── results/              # Images restaurées (auto-créé)
```

## Utilisation

1. **Charger** une image (glisser-déposer ou parcourir)
2. **Activer** les modules souhaités avec les interrupteurs
3. **Régler** les paramètres via les curseurs
4. Cliquer **Restaurer**
5. **Télécharger** le résultat

## Pipeline de traitement

L'ordre d'application est optimisé :

```
Image originale
    → Suppression poussière   (évite d'amplifier les artefacts)
    → Suppression rayures
    → Restauration couleurs   (après nettoyage pour meilleur résultat)
    → Recadrage / deskew
    → Image restaurée
```

## Formats supportés

JPG · PNG · BMP · TIFF · WebP — taille max 20 Mo
