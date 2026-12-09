# Wahoo KICKR

Retrouvez vos séances Wahoo (home trainer KICKR et toute séance synchronisée avec le cloud Wahoo) dans Gladys Assistant : statistiques de la dernière séance, déclencheur de scène à chaque nouvelle séance et widget de tableau de bord.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Wahoo KICKR** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

L'intégration lit votre propre compte Wahoo via l'API Cloud de Wahoo (accès internet nécessaire, pas de connexion locale).

1. Créez une application sur le [portail développeur Wahoo](https://developers.wahooligan.com/) et autorisez-la avec votre compte Wahoo, avec le scope `workouts_read` et l'accès hors ligne.
2. Dans l'onglet **Configuration** de l'intégration, collez l'**identifiant client**, le **secret client** et le **jeton de rafraîchissement** obtenus.
3. Choisissez l'intervalle de rafraîchissement (15 minutes par défaut : l'API Wahoo est limitée en débit).
4. Enregistrez, puis cliquez sur **Tester la connexion Wahoo** : le nom de la dernière séance s'affiche sous le bouton.

Wahoo renouvelle le jeton de rafraîchissement à chaque utilisation : l'intégration garde le jeton courant dans son propre volume de données. Si vous collez un nouveau jeton dans la configuration, il le remplace.

## Utilisation

L'intégration crée un appareil, **Wahoo last workout**, avec le nom, la durée (min), la puissance moyenne (W) et la vitesse moyenne (km/h) de votre séance la plus récente. Ajoutez-le depuis la liste de découverte, puis utilisez-le sur vos tableaux de bord et dans vos scènes. Les valeurs sont lues à l'intervalle configuré.

## Scènes et tableaux de bord

- **Déclencheur « Nouvelle séance »** : se déclenche une fois quand une nouvelle séance apparaît dans votre compte Wahoo (les séances déjà présentes au démarrage de l'intégration ne le déclenchent pas). Filtres facultatifs : l'appareil et l'ID du type de séance Wahoo. Variables pour la scène : nom, durée, puissance moyenne, vitesse moyenne, distance, calories.
- **Action « Rafraîchir les séances Wahoo »** : lit le cloud Wahoo immédiatement. Sorties : séance trouvée, nouvelle depuis la dernière annonce, nom, durée. Elle ne déclenche jamais le déclencheur elle-même : c'est le prochain rafraîchissement planifié qui s'en charge.
- **Widget « Dernière séance Wahoo »** : durée, puissance et vitesse moyennes de la dernière séance, son nom et sa date (UTC), et un bouton **Rafraîchir maintenant**.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-wahoo-kickr/issues).
