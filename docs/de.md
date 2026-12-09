# Wahoo KICKR

Holen Sie Ihre Wahoo-Trainings (KICKR-Smart-Trainer und alle mit der Wahoo-Cloud synchronisierten Einheiten) in Gladys Assistant: Werte der letzten Einheit, ein Szenen-Auslöser für jedes neue Training und ein Dashboard-Widget.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Wahoo KICKR** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Die Integration liest Ihr eigenes Wahoo-Konto über die Wahoo-Cloud-API (Internetzugang nötig, keine lokale Verbindung).

1. Erstellen Sie im [Wahoo-Entwicklerportal](https://developers.wahooligan.com/) eine App und autorisieren Sie sie mit Ihrem Wahoo-Konto, mit dem Scope `workouts_read` und Offline-Zugriff.
2. Fügen Sie im Reiter **Konfiguration** der Integration die **Client-ID**, das **Client-Secret** und das erhaltene **Refresh-Token** ein.
3. Wählen Sie das Aktualisierungsintervall (standardmäßig 15 Minuten: Die Wahoo-API ist ratenbegrenzt).
4. Speichern Sie und klicken Sie auf **Wahoo-Verbindung testen**: Der Name des letzten Trainings erscheint unter dem Knopf.

Wahoo erneuert das Refresh-Token bei jeder Nutzung: Die Integration speichert das aktuelle in ihrem eigenen Datenvolumen. Ein neu in die Konfiguration eingefügtes Token ersetzt es.

## Nutzung

Die Integration legt ein Gerät an, **Wahoo last workout**, mit Name, Dauer (Min.), Durchschnittsleistung (W) und Durchschnittsgeschwindigkeit (km/h) Ihres letzten Trainings. Fügen Sie es aus der Erkennungsliste hinzu und nutzen Sie es in Dashboards und Szenen. Die Werte werden im eingestellten Intervall gelesen.

## Szenen und Dashboards

- **Auslöser „Neues Training“**: löst einmal aus, wenn ein neues Training in Ihrem Wahoo-Konto erscheint (beim Start bereits vorhandene Trainings lösen nicht aus). Optionale Filter: das Gerät und die Wahoo-Trainingstyp-ID. Variablen für die Szene: Name, Dauer, Durchschnittsleistung, Durchschnittsgeschwindigkeit, Distanz, Kalorien.
- **Aktion „Wahoo-Trainings aktualisieren“**: liest die Wahoo-Cloud sofort. Ausgaben: Training gefunden, neu seit der letzten Meldung, Name, Dauer. Sie löst den Auslöser nie selbst aus: Das übernimmt die nächste geplante Aktualisierung.
- **Widget „Letztes Wahoo-Training“**: Dauer, Durchschnittsleistung und -geschwindigkeit des letzten Trainings, sein Name und Datum (UTC) sowie ein Knopf **Jetzt aktualisieren**.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-wahoo-kickr/issues).
