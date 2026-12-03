<div align="center">
  <!-- https://badges.pages.dev/ -->
  <img src="https://img.shields.io/badge/JavaScript-000?logo=javascript&logoColor=F7DF1E&style=for-the-badge" alt="JavaScript Badge"/>
  <img src="https://img.shields.io/badge/react_native-000?style=for-the-badge&logo=react&logoColor=%2361DAFB" alt="React Native Badge"/>
</div>

# iNat Swiper 🌿

<table>
  <tr>
    <td align="center"><img src="assets/images/mdimgs/1.png" width="180" alt="iNat Swiper sign-in screen"/></td>
    <td align="center"><img src="assets/images/mdimgs/2.png" width="180" alt="Observation filters screen"/></td>
    <td align="center"><img src="assets/images/mdimgs/3.png" width="180" alt="Stack of observation cards"/></td>
    <td align="center"><img src="assets/images/mdimgs/4.png" width="180" alt="Swipe card with identification feedback"/></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/images/mdimgs/5.png" width="180" alt="Identification modal with taxon suggestions"/></td>
    <td align="center"><img src="assets/images/mdimgs/6.png" width="180" alt="Observation details with annotations and projects"/></td>
    <td align="center"><img src="assets/images/mdimgs/7.png" width="180" alt="Empty observation feed with a mole illustration"/></td>
    <td align="center"><img src="assets/images/mdimgs/8.png" width="180" alt="Observation card playing audio"/></td>
  </tr>
</table>

## Features

### Sign in with iNaturalist

- Sign in using an iNaturalist API token.
- Use the **Need an API token?** link to open iNaturalist's token page.
- Your token is saved locally on your device for authenticated actions.

### Find observations

Filter the observations you want to review by:

- **Quality grade:** Casual, Needs ID, and Research Grade.
- **Category:** birds, amphibians, reptiles, mammals, fishes, mollusks, arachnids, insects, plants, fungi, protozoans, or any category.
- **Observation traits:** captive, threatened, introduced, popular, has sounds, has photos, or identification disagreements.
- **Taxonomic rank:** set high and low rank limits.
- **Sort order:** observed date, updated date, favorites, random, or geographic score; ascending or descending.
- **Annotations:** include or exclude observations by annotation and, where available, annotation value.

Reviewed observations are excluded for the signed-in iNaturalist user. More observations are fetched as you work through the deck.

### Swipe through a card deck

- Swipe left to skip an observation and mark it as reviewed on iNaturalist.
- Swipe right to open the identification modal and suggest an ID.
- See a stack of upcoming cards behind the current observation.
- Tap the left or right side of a card's photo to browse its other photos.
- View the observation's taxon, observer, and identification count on the card.

### Suggest an identification

- Search for a taxon to identify the observation.
- Review the observation's identification and comment history.
- Add an optional comment to your identification.
- Submit your identification to iNaturalist.

### Observation details

From the identification modal, open the observation's map or details:

- View the observation's available location on a map.
- Review annotations and their agree/disagree votes.
- Suggest an annotation, vote on annotations, or remove your own annotation.
- Browse the observation's projects and search projects you belong to.
- Add the observation to a project or remove it from a project you added it to.
- View observer attribution and open the observation's license information.

## Getting started

### Requirements

- Node.js and npm
- An iNaturalist account and API token
- Expo Go for device testing, or an Android/iOS development environment

### Run the app

```bash
npm install
npm start
```

Then scan the QR code with Expo Go, or run one of the platform scripts:

```bash
npm run android
npm run ios
npm run web
```

On the login screen, paste your iNaturalist API token and choose **Log In**. Use **Need an API token?** if you do not have one yet.

## Built with

- iNaturalist API
- React Native
- Expo and Expo Router
