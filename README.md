# SymbioLeague: Reinventing Competition

A futuristic abstract sport game where competitors must cooperate to keep the sport alive while competing for personal glory.

## 🎮 Play

Simply open `index.html` in a modern browser (Chrome, Firefox, Edge). No server or build tools required!

## 🎯 Game Concept

In SymbioLeague, you are one of several abstract athletes in a minimalist neon arena. The twist? **Everyone shares a global "Spectacle Meter"**. If the match becomes boring or too selfish, the meter drops and the sport "dies" — nobody wins.

At the same time, each player has a personal **"Spotlight Score"**. To win, you must:
1. Have the **highest Spotlight Score** when time runs out
2. Keep the **Spectacle Meter above threshold**

This creates a unique tension: you need your rivals to also make great plays (to keep the sport alive), but you want the spotlight for yourself!

## 🕹️ Controls

- **WASD** or **Arrow Keys**: Move
- **Space**: Dash (short burst with cooldown)
- **J**: Pass the orb

## 📊 Mechanics

### Spectacle Meter (Top of screen)
The shared meter that must stay above the red threshold line:
- **Rises** with: Fast passes, wall bounces, combos, stylish plays
- **Falls** with: Idle orb, hoarding, dropped passes

### Spotlight Score (Bottom of screen)
Your personal score:
- **Rises** when: You're part of stylish sequences, risky plays

### Rule Pulses
Every ~20 seconds, a temporary rule mutation appears:
- **Assist Mania**: Pass bonuses doubled!
- **Selfless Streak**: Holding the orb drains your Spotlight to the Spectacle Meter
- **Mirror Glory**: Great plays boost everyone's Spectacle

## 🏆 Win Condition

- If Spectacle Meter < threshold when time ends → **The crowd leaves, nobody wins**
- Otherwise → **Highest Spotlight Score wins**

## 🎨 Theme: "Reinventing Competition"

SymbioLeague embodies the theme through:
- **Redefining competition**: The sport itself is the primary "team" all players must protect
- **Non-traditional scoring**: Win conditions create tension between selfish and collaborative play
- **Rule Pulses**: Temporarily change what "good play" means, forcing constant adaptation

*"In the leagues of tomorrow, sports that don't entertain die. Athletes now compete to keep the show alive."*

## 🛠️ Technical Details

- **Pure vanilla JavaScript** — no frameworks or build tools
- **HTML5 Canvas 2D** rendering
- **60 FPS** target performance
- Works offline — no server required

## 📁 Project Structure

```
├── index.html   # Entry point
├── style.css    # Basic styling
├── game.js      # All game logic
└── README.md    # This file
```