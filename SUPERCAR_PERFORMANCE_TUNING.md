# Controlled 120 km/h vehicle tuning

15 November 2026. Collision restoration passed before this upgrade. Primary configuration: **`src/city/VehicleTuning.js`**. Metres, seconds and radians; one world unit is one metre, matching the 4.05 m supplied car and 7 m roads.

## Settings

| Setting | Before | Current |
|---|---|---|
| Manual forward cap | 9.72 m/s ≈34.99 km/h | **33⅓ m/s =120 km/h** |
| Reverse cap | 2.78 m/s ≈10.01 km/h | 2.7778 m/s =10 km/h |
| Launch acceleration coefficient | 3.5 m/s² | **4.55 m/s², +30%** |
| Forward acceleration curve | Linear falloff .45 relative to old cap | `4.55 × (1 − .25 × (v / max)²)` |
| Manual braking | 7.5 m/s², immediate pedal | 7.5–13 m/s² with speed; exponential pedal response 10/s |
| Reverse engagement | .30 s after stopping | Preserved; forward braking cannot instantly become reverse |
| Coasting | `.65 + .045 × abs(v)` | Preserved |
| Steering low-speed limit | `.62 / (1 + .08 × abs(v))` | Preserved, additionally limited to 8 m/s² lateral acceleration |
| Steering response | Rate cap 2.8 rad/s | Same rate cap plus manual exponential response 8/s |
| Wheelbase / source roll radius | 2.5 m / .34 m | Preserved; exterior rig still adapts to its .306 m tyre radius |
| Auto Drive cruise / turn | 4.6 /1.5 m/s | **Preserved: 16.56 /5.4 km/h** |
| Auto acceleration / braking | 1.5 /2.4 m/s² requested | Preserved |

Manual speed is clamped in the actual controller; the HUD uses `toKmh(actualSpeed)` and a short telemetry filter, never an independent speed animation. No Shift/boost, nitro or temporary multiplier exists. Steering uses `min(lowSpeedLimit, atan(8 × wheelbase / v²))`, limiting full-lock lateral acceleration at high speed. Comfortable exploration uses brief throttle/coast around 40–65 km/h; tight corners still require braking.

Auto Drive sets `profile:'auto'` on the **same controller**. It retains its old engine calibration and direct proportional braking so parking behavior is preserved. Engine/brake/steering conversion is shared with the central config instead of repeating hardcoded coefficients in the navigator. Auto Drive cannot accelerate to the manual 120 km/h cap.

The +30% figure describes the launch acceleration coefficient. Because the old acceleration curve tapered strongly against a 35 km/h cap, speed after one second changes from about 3.235 to 4.543 m/s (about +40%); the complete curves are not a uniform 30% multiplier at every speed.

## Measured controller calibration

Actual controller simulation at 60 Hz on an isolated open-surface fixture, from `artifacts/vehicle-repair/calibration.json`:

| Reached speed | Simulated time from rest | Travel |
|---|---|---|
| 25 km/h | 1.53 s | 5.40 m |
| 60 km/h | 3.75 s | 31.79 m |
| 100 km/h | 6.50 s | 93.37 m |
| 120 km/h | **8.05 s** | **140.86 m** |

| Initial speed, full progressive brake | Simulated stop time | Stop distance |
|---|---|---|
| 25 km/h | 1.00 s | 3.62 m |
| 60 km/h | 2.07 s | 16.85 m |
| 120 km/h | 3.47 s | **52.70 m** |

These are model measurements without browser input latency or driver reaction distance. The real browser additionally accelerates from standstill through 25/60/100/120 km/h on the existing cross street, using W and actual car motion. Braking tests at each range use independent starting poses/momenta on that street. See the regression report for captures and actual results.

## Camera and safety

Chase distance grows smoothly from 7.2 to 9.2 m, height from 3.2 to 3.5 m, and FOV from 50° to 54° using a smooth speed curve. Follow response increases modestly at speed, and existing steering anticipation/obstruction checks remain. No camera shake or visual roll was added. First-person keeps the validated 1.2 m hood-view profile and 58° FOV; C switching and saved store camera mode remain intact.

Movement uses the existing 60 Hz fixed simulation. Public update delta is bounded to 1/30 s; sweeps check intermediate movement/rotation, including a high-speed thin-wall test. Car visuals have no physical vertical degree of freedom. Collision response never adds a launch/pushout impulse.

## Practical limits

120 km/h is a cap, not an appropriate cornering speed for this compact city. Existing straight length is just enough to demonstrate the full acceleration run, and 120 km/h requires substantial braking distance before a junction. The city was not expanded or redesigned to create a racetrack. Use lower manual speeds or the slower Auto Drive profile for store approaches. No physical-phone performance certification or new engine recording is claimed.
