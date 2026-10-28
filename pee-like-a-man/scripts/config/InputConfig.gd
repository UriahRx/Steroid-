class_name InputConfig
extends Resource
## Tunable input parameters. Initial values are design guesses, NOT player-validated.

## Exponential smoothing time constant for motion aim (seconds).
@export_range(0.0, 1.0) var smoothing_sec: float = 0.15
## Dead zone applied to normalized aim (0..1).
@export_range(0.0, 0.5) var dead_zone: float = 0.03
## Side tilt (roll) in degrees that maps to full horizontal aim.
@export_range(5.0, 60.0) var max_tilt_x_deg: float = 25.0
## Forward/back tilt (pitch) in degrees that maps to full depth aim.
@export_range(5.0, 60.0) var max_tilt_y_deg: float = 20.0
## Weight of gyro wrist-twist (yaw) added to horizontal aim. 0 = off (experimental).
@export var yaw_weight: float = 0.0
## Yaw integrator leak, pulls the twist estimate back to 0 to fight drift.
@export var yaw_leak_per_sec: float = 0.8
@export var max_yaw_deg: float = 30.0
## Touch drag: full screen-width drag moves aim by this many normalized units.
@export var touch_gain: float = 2.5
@export var keyboard_speed: float = 1.5
## Seconds to wait for a non-zero sensor reading before reporting "unavailable".
@export var sensor_grace_sec: float = 1.5
## Minimum vector length (m/s^2) for a gravity/accelerometer reading to count as valid.
@export var min_gravity_len: float = 3.0
@export var calibration_sample_sec: float = 1.0
@export var sensitivity_levels: PackedFloat32Array = PackedFloat32Array([0.6, 1.0, 1.5])
