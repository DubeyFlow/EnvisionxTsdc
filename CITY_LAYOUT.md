# ENVISION — District Layout & Spatial Production Contract

Version: 1.0 · 12 November 2026  
Status: DESIGN SPECIFICATION — not implemented  
Companions: [Creative direction](CREATIVE_DIRECTION.md) · [Asset manifest](ASSET_MANIFEST.md)

## 1. Coordinate and truth conventions

This is a fictional website district. These coordinates, building envelopes and road dimensions are proposed design data, not TSDC measurements. The real-campus coordinate system remains separate.

- Units: metres. Right-handed Three.js world: +X east, +Y up, +Z south. North is -Z.
- Origin: centre of the cross street at (0, 0, 0).
- Approximate authored site bounds: X [-145,145], Z [-105,105]. No drivable space exists outside the district.
- Nominal road surface Y=0; pavement Y=0.14. Thresholds at pavement height, with explicit ramps at entry crossings.
- Building dimensions below are world-axis X span × Z span, not necessarily local mesh width/depth.
- Cardinal heading N/E/S/W is semantic. The implementation must convert it consistently to model yaw; do not assume imported GLB forward axes.

This coordinate schedule refines the earlier audit sketch: east/west landmarks are moved onto the straight road sections, with clear gaps between plots. Use this document as the authoritative proposed layout when implementation is approved.

## 2. Plan and hierarchy

```text
                                    NORTH (-Z)

                   CAMPUS CENTER                 SCHEDULE STATION
                     (-38,-82)                       (38,-82)
                         |                               |
              .==========o===============================o==========.
              |         NORTH ROAD / Signal Loop                     |
    MEDIA     |                                                       |   ARCADE
  (-112,-28)--o          NORTH PLAZA / quiet lawn                     o--(112,-28)
              |          map sculpture + shade                       |
              T================ CROSS STREET ========================T
              |         raised pedestrian crossing                   |
    TSDC      |                                                       |   ARENA
  (-112,22)---o          SOUTH PLAZA / festival commons               o--(112,22)
              |          seating + graphic paving                    |
              '==========o===============T===============o==========='
                         |               |               |
                        HQ               |          REGISTRATION
                     (-38,80)       ARRIVAL BAY          (38,80)
                                      (0,68)

                           SOUTH (+Z) / opening camera
```

Schematic symbols are not at identical scale: o = destination road access; T = connected road junction. The exact coordinate tables and arcs below control geometry.

Visual structure:

1. The compact car and road frame the visitor's immediate action.
2. HQ + Registration form an asymmetric south gateway; no physical gate blocks entry.
3. Arena anchors the east with mass, Campus Center anchors the north-west with roof shape, Schedule with its narrow sign mast.
4. The two plaza halves provide breathing room and cross-district views.
5. Rear courtyards, trees and workshop boundary walls close the world. Do not add a random skyline of unreachable destination-looking buildings.

## 3. Road geometry

### Signal Loop

The road centreline is a rounded rectangle with straight extents X=±75 and Z=±50. Centreline corner radius: 12 m. Tangency coordinates:

| Corner | Incoming/outgoing tangent points X/Z | Arc centre X/Z |
| --- | --- | --- |
| NW | (-75,-38) ↔ (-63,-50) | (-63,-38) |
| NE | (63,-50) ↔ (75,-38) | (63,-38) |
| SE | (75,38) ↔ (63,50) | (63,38) |
| SW | (-63,50) ↔ (-75,38) | (-63,38) |

Road width: 7 m, two 3.5 m lanes. Left-hand traffic; lane centres offset 1.75 m from centreline. The outer lane follows N road eastbound → E road southbound → S road westbound → W road northbound. The inner lane travels in the reverse direction.

Corner geometry must be generated from the same centreline and width contract used by navigation, marking, pavement and collision. No separate hand-drawn route curve that leaves the asphalt.

### Cross Street

- Straight road centreline: (-75,0) → (75,0), 7 m wide, both directions.
- Junction W-T at (-75,0) and E-T at (75,0) connect to the loop as real T junctions.
- At (0,0), a 10 m-long raised pedestrian table connects plaza halves. This is a straight road crossing, not a four-way vehicle junction.
- Remove pavement/kerbs across the junction mouths. Give turns a tested vehicle-centreline radius of at least 7 m, with a swept-envelope margin for the body.

### Arrival spur

- Centreline: (0,50) → (0,74), 7 m wide.
- S-T at (0,50) joins the loop; spawn pose (0,68), heading N.
- The final 8 m is an arrival apron with a turning pocket, not a route to an unmodelled city.
- Arrival spawn and safe reset volume must be reserved from decorative objects and parked-car props.

### Road lengths and travel targets

Loop centreline length: approximately 479 m, excluding parking and the spur. Cross Street adds 150 m. A loop at a constant 35 km/h would take about 49 seconds; corners and comfortable braking should yield roughly 55–70 seconds. Nearby HQ/Registration journeys should take around 8–15 seconds after pull-out. Measure actual travel after controller tuning rather than enforcing timing through teleportation or speed jumps.

### Street edge

Three-metre pavements flank the roads outside corner/junction adjustments. Bollards are restricted to pedestrian boundary segments; no bollard within a driveway. Use shallow bevels on kerbs. Cars collide with safe pavement boundaries; they do not need suspension physics to climb arbitrary steps.

Initial junction speed target 10–12 km/h; loop corner target 12–16 km/h; driveway/parking target 4–6 km/h. Values are tuning targets; path curvature, wheelbase and collision testing determine final safe speeds.

## 4. Fixed plots and destination transforms

Building dimensions include canopies and permanent projecting details. Foundations/plot landscaping must remain inside the plot and clear of the access corridor. The front face indicated below faces the roadway.

| ID | Destination | Centre X/Z | Envelope X × Z | Main / max height | Front face | Threshold X/Z |
| --- | --- | --- | --- | --- | --- | --- |
| hq | ENVISION HQ | (-38,80) | 30 × 22 | 10 / 13 m | N | (-38,69) |
| registration | Registration Hub | (38,80) | 26 × 20 | 7 / 9 m | N | (38,70) |
| events | Event Arena | (112,22) | 32 × 34 | 13 / 16 m | W | (96,22) |
| arcade | Game Arcade | (112,-28) | 28 × 24 | 11 / 12 m | W | (98,-28) |
| schedule | Schedule Station | (38,-82) | 28 × 20 | 8 / 17 m | S | (38,-72) |
| campus | Campus Navigation Center | (-38,-82) | 30 × 22 | 10 / 12 m | S | (-38,-71) |
| media | Media Garage | (-112,-28) | 30 × 24 | 9 / 11 m | E | (-97,-28) |
| tsdc | TSDC Building | (-112,22) | 30 × 28 | 12 / 14 m | E | (-97,22) |

Threshold Y=0.14 for the camera anchor unless an authored ramp/platform requires a documented adjustment. The TSDC pavilion's accessible route belongs to the fictional set, not a claim about real TSDC accessibility.

### Parking and approach positions

Each bay is 10 m along the road × 6 m across it, holding one player car and a forgiving trigger. Heading follows the outer lane; reverse-drive arrivals use the road graph to reach a legal approach. Do not rotate the car in place on arrival.

| Destination | Road centreline access X/Z | Parking centre X/Z | Parked heading | Entry trigger volume X × Z |
| --- | --- | --- | --- | --- |
| hq | (-38,50) | (-38,60) | W | 10 × 6 m |
| registration | (38,50) | (38,60) | W | 10 × 6 m |
| events | (75,22) | (86,22) | S | 6 × 10 m |
| arcade | (75,-28) | (86,-28) | S | 6 × 10 m |
| schedule | (38,-50) | (38,-60) | E | 10 × 6 m |
| campus | (-38,-50) | (-38,-60) | E | 10 × 6 m |
| media | (-75,-28) | (-86,-28) | N | 6 × 10 m |
| tsdc | (-75,22) | (-86,22) | N | 6 × 10 m |

Reserve approximately 18 m of clear frontage centred on every road access for a shallow entry/exit pull-in, crossing the pavement with a flush driveway. This frontage is the starting envelope; extend it if swept-path testing needs more length. The parking bay surface is level with the road; a separate pedestrian route rises to the threshold. Bay-to-door space is a forecourt, never a new unverified campus room.

Enter availability: vehicle centre inside the bay trigger, speed under 1 km/h, heading within 25 degrees of the parking pose, no active collision recovery. Highlight the entrance earlier at a proximity distance of roughly 15 m, but do not open content automatically.

The visual portal is the actual threshold. The road-access point, parking pose, trigger volume and content-entry camera anchor are distinct data fields.

## 5. Plazas, sightlines and street dressing

North Plaza: centre (0,-25), principal usable envelope X [-52,52], Z [-40,-10]. Quiet lawn, map sculpture, one shade structure and benches along edges. The sculpture is an abstract folded V, not a replica of real campus architecture.

South Plaza: centre (0,25), principal usable envelope X [-52,52], Z [10,40]. Paper-tone paving, red painted inlay, seating and one small ENVISION graphic wall. No invented stage programme or crowd counts.

Pedestrian links run on X=0 toward the raised table. Keep the crossing clear from Z [-10,10]. Pedestrians remain on predictable plaza paths; vehicles cannot drive through these lawns/pedestrian areas. Use art-integrated low walls/planters and simple collision volumes instead of invisible barriers on an apparently open road.

Sightline rules:

- Keep the near 12 × 12 m triangle at each T junction free of opaque objects above 0.6 m. Check actual turning camera views too.
- Avoid trees between the arrival bay and primary HQ/Registration signs.
- Keep a central view corridor about 18 m wide across each plaza toward the Campus Center and Schedule mast.
- Shrubs near pull-ins remain under 0.8 m. Trees are set back from entrances and use narrow/trimmable crowns.
- Entry signs face the street; blade signs support oblique approaches. Projected DOM labels appear only for selected/nearby destinations and do not stack over every roof.
- Background walls/trees enclose the site beyond the outer plots. Mark closed service entrances clearly; no fake enter prompts.

## 6. Navigation graph production contract

The geometry table defines road alignment, not a complete lane graph. Implementation must build directed lane-centre edges, intersection turn edges, corner arcs, destination pull-ins and parking connectors from it.

Required graph elements:

| Element | Required data |
| --- | --- |
| Lane edge | ID, start/end ports, centreline samples, lane width, direction, length, speed limit, enabled flag |
| Turn edge | Junction ID, legal entry/exit lane, curvature, speed limit, swept clearance |
| Destination | ID, approach edge, driveway entry/exit, parking pose, trigger, threshold and content key |
| Recovery | Safe lane pose, allowed heading, vehicle clearance and last-valid timestamp |
| Route status | Planned path, distance remaining, active destination, blocked/invalid reason |

Split straight edges at every access point and junction. Examples of named centreline junctions: W-T (-75,0), E-T (75,0), S-T (0,50). Use separate lane ports around each junction; do not put every lane on the same centre point.

Required turns:

- W-T: N↔S continuation and both legal connections to/from eastbound/westbound Cross Street.
- E-T: N↔S continuation and both legal connections to/from Cross Street.
- S-T: E↔W continuation and both legal connections to/from the arrival spur.
- Four corners: continuous rounded turns for each lane, not an instantaneous 90-degree heading change.
- Parking: outer-lane entry → shallow pull-in → parking pose → exit connector → outer lane. No automatic U-turn across traffic to save distance.

A* uses non-negative edge costs: length plus turn penalties. Follow the resulting route with curvature-constrained steering and braking through the same car controller used by Free Drive. The short cross street must be chosen when it provides the lower legal cost. The HUD route is drawn from the route actually followed.

Manual override cancels Auto Drive. A blocked route brakes before contact and replans where another legal route exists. If no route is available, remain stationary and offer retry, Free Drive or Open Now. Never imply successful arrival while the car is stuck.

No traffic simulation is required for release one. Stop/yield markings, approach braking and collision avoidance remain necessary. Future traffic must plug into obstacle/turn reservation data, not change destination IDs.

## 7. Camera staging and scene transitions

Arrival pose: car (0,0,68), heading N. Initial chase camera approximately (0,2.8,74.5), targeting the car plus road look-ahead. This defines a starting composition; final camera collision and asset bounds govern exact coordinates. HQ and Registration sit to either side; an intro rise can frame the distant north landmarks before settling.

Author these anchors per building: signAnchor, thresholdAnchor, entryCamera, contentFrame, returnCamera and parkingPose. Store them in local asset coordinates with transforms, not in ad hoc DOM offsets. Include a content-frame safe area for portrait mobile.

The entry camera begins at the parked car and ends on a short authored threshold view, then presents DOM content. It does not require modelling an entire interior behind each door. Save the vehicle pose exactly before entry. Close returns to that pose and the prior camera mode. Quick Browse bypasses the camera trip and preserves the car.

The real campus viewer is a different scene/mode under the same renderer. Retain city scene state while it is suspended; stream/deactivate resources according to memory budgets. No iframe or second concurrent campus renderer as the final integration.

## 8. Functional content and truthful location mapping

City destination IDs are hq, events, registration, campus, schedule, media, arcade and tsdc. These represent website functions, not real campus venues.

Real event records reference independently verified campus building/floor/room IDs. Arena → Find Venue and Schedule → Find Venue open the Campus Center module with the actual floor/room selection. They may offer Auto Drive to the city Campus Center as an optional experience; information access does not require that trip.

Maintain explicit state/URLs for destination content, selected event, campus floor/room and optional scan mode. Browser Back/Forward must restore the correct content context without re-running the intro. Legacy explorer links need an adapter; never silently map a prototype room to a real room based only on a similar name.

## 9. Graybox versus final artwork

Graybox uses simple road surfaces, collision shapes, a vehicle proxy and labelled destination volumes solely to test navigation scale, turning, camera clearance and entry/return. Use a development stamp and neutral materials. Existing procedural campus geometry can test the campus integration separately.

Final city uses approved authored landmark assets and the material/graphic system in CREATIVE_DIRECTION.md. Road surfaces, pavement profiles, kerb placement, collision proxies and instance distribution may remain generated from approved data. Procedural distribution is not permission to generate random final landmark architecture.

An unavailable final landmark asset falls back to an original illustrated elevation/arrival map plus usable DOM navigation in an explicit degraded mode. Graybox cubes are not the published artwork fallback.

## 10. Spatial acceptance and route tests

1. Validate envelope/plot separation numerically: zero overlaps between permanent building/canopy geometry, roads, bay envelopes and reserved approach corridors.
2. Drive the loop both directions and Cross Street both directions in chase/cockpit. No geometry seams, trapped vehicle corners or camera clipping on legal paths.
3. Test every legal T-junction turn and all eight parking approaches with the production car footprint and at least 0.5 m clearance from solid scenery.
4. From arrival, Auto Drive to each destination; then test all 56 ordered destination pairs. Every pair either reaches the target bay or explicitly reports an intentionally disabled route; normal release configuration must connect all pairs.
5. Test navigation while off-route, facing away, stationary in the spur and after manual cancellation. No teleport, spin-in-place or incorrect arrival claim.
6. Test one blocked edge with a legal alternate, then a fully disconnected destination. Demonstrate rerouting and safe failure respectively.
7. Measure typical nearest-destination and complete-loop travel times; revise road/controller tuning if routine navigation feels like a lengthy commute.
8. At arrival and every threshold, verify required signs and sightlines at desktop/mobile sizes. Confirm the route line is on legal road surfaces and never crosses a closed plaza.
9. Enter/exit each content destination ten times; return car pose within 1 cm / 1 degree, no multiplied listeners, no accumulating scene objects.
10. Review an overhead plan, four cardinal street views, eight entry views, cockpit/chase pairs and portrait mobile captures. Acceptance requires both spatial functionality and the separate final-art gate.
