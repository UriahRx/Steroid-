class_name TestRangeConfig
extends Resource
## Phase 0 test range layout. World units are metres.

@export var target_center: Vector3 = Vector3(0, 0.42, -1.6)
@export var target_radius: float = 0.3
## Horizontal reach of the landing point at aim.x = ±1.
@export var lateral_range: float = 0.9
## Forward distance of the landing point at aim.y = -1 / +1.
@export var near_distance: float = 0.7
@export var far_distance: float = 2.6
## Abstract stream nozzle at the bottom of the view (no anatomy).
@export var nozzle_position: Vector3 = Vector3(0, 0.95, -0.25)
@export var countdown_sec: float = 3.0
## Continuous on-target hold time that counts as the "first hit" (Gate 0 metric).
@export var first_hit_hold_sec: float = 0.3
