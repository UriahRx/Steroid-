class_name MotionInput
extends Node
## Reads gravity / accelerometer / gyroscope and outputs a calibrated, smoothed,
## normalized aim in -1..1 (before sensitivity/invert, which AimController applies).

signal calibration_finished(success: bool)

enum Health { WAITING, OK, ACCEL_FALLBACK, UNAVAILABLE }

var config: InputConfig

var raw_gravity := Vector3.ZERO
var raw_accel := Vector3.ZERO
var raw_gyro := Vector3.ZERO
## Gravity estimate actually used (gravity sensor, or low-passed accelerometer).
var gravity := Vector3.ZERO
var health: int = Health.WAITING

var angles := Vector2.ZERO
var reference := Vector2.ZERO
var has_reference := false
var yaw_deg := 0.0
var aim := Vector2.ZERO

## When true, raw readings come from inject() instead of Input (tests, desktop sim).
var use_injected := false

var _no_signal_time := 0.0
var _calibrating := false
var _calib_time := 0.0
var _calib_samples: Array[Vector3] = []


func inject(gravity_v: Vector3, accel_v: Vector3 = Vector3.ZERO, gyro_v: Vector3 = Vector3.ZERO) -> void:
	use_injected = true
	raw_gravity = gravity_v
	raw_accel = accel_v
	raw_gyro = gyro_v


func is_calibrating() -> bool:
	return _calibrating


func calibration_progress() -> float:
	return clampf(_calib_time / maxf(config.calibration_sample_sec, 0.01), 0.0, 1.0) if _calibrating else 0.0


func begin_calibration() -> void:
	_calibrating = true
	_calib_time = 0.0
	_calib_samples.clear()


## Instant recenter on the current pose (used by the in-game RECENTER button).
func recenter() -> bool:
	if not is_healthy():
		return false
	reference = angles
	has_reference = true
	yaw_deg = 0.0
	aim = Vector2.ZERO
	return true


func is_healthy() -> bool:
	return health == Health.OK or health == Health.ACCEL_FALLBACK


func _physics_process(delta: float) -> void:
	step(delta)


func step(delta: float) -> void:
	if not use_injected:
		raw_gravity = Input.get_gravity()
		raw_accel = Input.get_accelerometer()
		raw_gyro = Input.get_gyroscope()

	if raw_gravity.length() >= config.min_gravity_len:
		gravity = raw_gravity
		health = Health.OK
	elif raw_accel.length() >= config.min_gravity_len:
		# No gravity sensor: low-pass the accelerometer to strip hand shake.
		gravity = raw_accel if gravity == Vector3.ZERO else gravity.lerp(raw_accel, MotionMath.smooth_factor(delta, 0.12))
		health = Health.ACCEL_FALLBACK
	else:
		# A zero reading may just mean the sensor has not started yet: wait before failing.
		_no_signal_time += delta
		health = Health.UNAVAILABLE if _no_signal_time > config.sensor_grace_sec else Health.WAITING
		aim = aim.lerp(Vector2.ZERO, MotionMath.smooth_factor(delta, config.smoothing_sec))
		if _calibrating and health == Health.UNAVAILABLE:
			_calibrating = false
			calibration_finished.emit(false)
		return
	_no_signal_time = 0.0
	angles = MotionMath.tilt_angles(gravity)

	if _calibrating:
		_calib_samples.append(gravity)
		_calib_time += delta
		if _calib_time >= config.calibration_sample_sec:
			_calibrating = false
			var mean := MotionMath.mean_direction(_calib_samples)
			reference = MotionMath.tilt_angles(mean)
			has_reference = true
			yaw_deg = 0.0
			aim = Vector2.ZERO
			calibration_finished.emit(true)
		return

	if not has_reference:
		reference = angles
		has_reference = true

	# Optional wrist twist: gyro rate around the gravity axis is yaw regardless of grip.
	if config.yaw_weight > 0.0 and raw_gyro != Vector3.ZERO:
		var yaw_rate := raw_gyro.dot(gravity.normalized())
		yaw_deg = MotionMath.leaky_integrate(yaw_deg, rad_to_deg(yaw_rate), delta, config.yaw_leak_per_sec)
	else:
		yaw_deg = 0.0

	var n := MotionMath.normalize(MotionMath.angle_delta(angles, reference), Vector2(config.max_tilt_x_deg, config.max_tilt_y_deg))
	n.x = clampf(n.x + config.yaw_weight * yaw_deg / config.max_yaw_deg, -1.0, 1.0)
	var target := Vector2(MotionMath.apply_dead_zone(n.x, config.dead_zone), MotionMath.apply_dead_zone(n.y, config.dead_zone))
	aim = aim.lerp(target, MotionMath.smooth_factor(delta, config.smoothing_sec))
