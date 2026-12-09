# Wahoo KICKR

Bring your Wahoo workouts (KICKR smart trainer sessions and any workout synced to the Wahoo cloud) into Gladys Assistant: stats of the last session, a scene trigger for each new workout, and a dashboard widget.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Wahoo KICKR** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration reads your own Wahoo account through the Wahoo Cloud API (internet access required, no local connection).

1. Create an application on the [Wahoo developer portal](https://developers.wahooligan.com/) and authorize it with your Wahoo account, with the `workouts_read` scope and offline access.
2. In the **Configuration** tab of the integration, paste the **client ID**, the **client secret** and the **refresh token** you obtained.
3. Choose the refresh interval (15 minutes by default: the Wahoo API is rate limited).
4. Save, then click **Test the Wahoo connection**: the last workout name shows up under the button.

Wahoo renews the refresh token at every use: the integration keeps the current one in its own data volume. If you paste a new token in the configuration, it replaces it.

## Usage

The integration creates one device, **Wahoo last workout**, with the name, the duration (min), the average power (W) and the average speed (km/h) of your most recent workout. Add it from the discovery list, then use it on your dashboards and in your scenes. Values are read at the configured interval.

## Scenes and dashboards

- **Trigger "New workout"**: fires once when a new workout shows up in your Wahoo account (workouts that already existed when the integration starts do not fire it). Optional filters: the device and the Wahoo workout type ID. Variables for the scene: name, duration, average power, average speed, distance, calories.
- **Action "Refresh Wahoo workouts"**: reads the Wahoo cloud immediately. Outputs: workout found, new since the last announcement, name, duration. It never fires the trigger itself: the next scheduled refresh does.
- **Widget "Last Wahoo workout"**: duration, average power and speed of the last workout, its name and date (UTC), and a **Refresh now** button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-wahoo-kickr/issues).
