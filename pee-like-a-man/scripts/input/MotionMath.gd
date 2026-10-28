class_name MotionMath
extends RefCounted
## Pure helpers for sensor → aim conversion. No engine state; unit-tested.
##
## Gravity only gives tilt relative to the ground (roll / pitch). It cannot give an
## absolute heading (yaw). Gyroscope gives angular VELOCITY (rad/s), not orientation,
## so any yaw estimate must be integrated and leaked back to zero to avoid drift.


## Returns (roll, pitch) in radians from a device-space gravity vector.
## roll: side-to-side tilt. pitch: forward/back tilt. Absolute values depend on the
## platform's axis convention; only differences against a calibrated reference are used.
static func tilt_angles(g: Vector3) -> Vector2:
	var roll := atan2(g.x, Vector2(g.y, g.z).length())
	var pitch := atan2(g.z, g.y)
	return Vector2(roll, pitch)


## Angle difference wrapped to [-PI, PI] so references near ±PI behave.
static func angle_delta(current: Vector2, reference: Vector2) -> Vector2:
	return Vector2(wrapf(current.x - reference.x, -PI, PI), wrapf(current.y - reference.y, -PI, PI))


## Rescales so output is 0 inside the dead zone and still reaches ±1 at the edge.
static func apply_dead_zone(v: float, dz: float) -> float:
	var a := absf(v)
	if a <= dz or dz >= 1.0:
		return 0.0
	return signf(v) * minf((a - dz) / (1.0 - dz), 1.0)


static func normalize(delta_rad: Vector2, max_deg: Vector2) -> Vector2:
	return Vector2(
		clampf(rad_to_deg(delta_rad.x) / max_deg.x, -1.0, 1.0),
		clampf(rad_to_deg(delta_rad.y) / max_deg.y, -1.0, 1.0))


## Frame-rate independent exponential smoothing factor for time constant tau.
static func smooth_factor(delta: float, tau: float) -> float:
	if tau <= 0.0:
		return 1.0
	return 1.0 - exp(-delta / tau)


## Leaky integration of an angular rate. Leak pulls the estimate toward 0 over time.
static func leaky_integrate(angle: float, rate: float, delta: float, leak_per_sec: float) -> float:
	return (angle + rate * delta) * exp(-leak_per_sec * delta)


## Average of unit vectors (for calibration sampling). Returns ZERO for empty input.
static func mean_direction(samples: Array[Vector3]) -> Vector3:
	var sum := Vector3.ZERO
	for s in samples:
		if s.length_squared() > 0.0:
			sum += s.normalized()
	return sum.normalized() if sum.length_squared() > 0.0 else Vector3.ZERO
