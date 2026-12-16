# Room lights and temperatures in Home Assistant

This optional dashboard card uses the logged-in frontend. The public viewer works offline without it. The card sends only the selected light levels and formatted temperatures to its local copy of the viewer. It opens the native Home Assistant dialog for the room's light, or the temperature sensor if no light is assigned. It never calls a device service directly.

## Install on your own instance

1. Put `docs/index.html` and `home-assistant/house-study-card.js` together in a new `www/house-study/` folder under your Home Assistant configuration directory. If this is the first time you have created `www`, restart Home Assistant to enable the static path.
2. In **Settings → Dashboards → Resources**, register `/local/house-study/house-study-card.js?v=1` as a JavaScript module. Use a new version number after updating either file. The viewer inherits the version query.
3. Add a **Manual** card to a dashboard view, ideally a dedicated panel view. Replace the two example IDs below with entities you select in Home Assistant. The configuration belongs in the dashboard only.

```yaml
type: custom:house-study-card
rooms:
  - name: Lounge
    light: light.example
    temperature: sensor.example
```

A room can have a light, a temperature sensor, or both. Use one entry per room. Choose a light group if several lamps share a room. Temperature sensors must report °C, °F or K. Unknown and unavailable states are indicated below the viewer. The simulated lighting preset applies anywhere a live light reading is missing.

| Area | Exact room names |
| --- | --- |
| Ground floor | Dining, Lounge, Kitchen, Hall, Utility / WC |
| First floor | Bedroom, Blue room, Red room, Bathroom |
| Attic | Loft, Desk |
| Basement | Storage, Utilities |
| Garden | Lawn, Outbuilding, Store, Garage, Drive |

**Privacy.** Home Assistant serves [static files under /local/](https://www.home-assistant.io/integrations/http/#hosting-files) without authentication. Anyone who can reach the URL can retrieve the static model. Use this method only if that exposure is acceptable. Keep tokens, configuration files and real entity IDs out of the static files and Git. The card requires the dashboard and the two files to share an origin. Only install a version of the JavaScript and viewer that you trust.

**Verify.** Open a room where you know the light state. Compare the room label with the device dialog. Confirm the temperature if configured. Changing Day, Dusk or Night changes the simulated light only. To disconnect the viewer, remove the card from your dashboard and unregister its resource.

[Custom card documentation](https://contributors.home-assistant.io/frontend/custom-ui/card/)
