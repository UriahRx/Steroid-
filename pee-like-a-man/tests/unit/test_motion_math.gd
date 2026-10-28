extends TestCase

const G := 9.81


func test_tilt_upright_is_zero_roll() -> void:
	var a := MotionMath.tilt_angles(Vector3(0, -G, 0))
	check_near(a.x, 0.0, "roll")


func test_roll_sign_and_magnitude() -> void:
	var t := deg_to_rad(20.0)
	var a := MotionMath.tilt_angles(Vector3(G * sin(t), -G * cos(t), 0))
	check_near(rad_to_deg(a.x), 20.0, "roll 20°", 0.01)


func test_pitch_delta_relative_to_reference() -> void:
	var ref := MotionMath.tilt_angles(Vector3(0, -G, 0))
	var t := deg_to_rad(15.0)
	var cur := MotionMath.tilt_angles(Vector3(0, -G * cos(t), G * sin(t)))
	var d := MotionMath.angle_delta(cur, ref)
	check_near(absf(rad_to_deg(d.y)), 15.0, "pitch delta 15°", 0.01)


func test_angle_delta_wraps() -> void:
	var d := MotionMath.angle_delta(Vector2(PI - 0.1, -PI + 0.1), Vector2(-PI + 0.1, PI - 0.1))
	check_v2(d, Vector2(-0.2, 0.2), "wrap across ±PI")


func test_dead_zone() -> void:
	check_near(MotionMath.apply_dead_zone(0.02, 0.03), 0.0, "inside dz")
	check_near(MotionMath.apply_dead_zone(-0.02, 0.03), 0.0, "inside dz neg")
	check_near(MotionMath.apply_dead_zone(1.0, 0.03), 1.0, "edge reaches 1")
	check_near(MotionMath.apply_dead_zone(-1.0, 0.03), -1.0, "edge reaches -1")
	check(MotionMath.apply_dead_zone(0.5, 0.03) < 0.5, "rescaled")


func test_normalize_clamps() -> void:
	var n := MotionMath.normalize(Vector2(deg_to_rad(50), deg_to_rad(-10)), Vector2(25, 20))
	check_v2(n, Vector2(1.0, -0.5), "clamp + scale")


func test_smooth_factor_frame_rate_independent() -> void:
	# Two 1/60 steps must equal one 1/30 step.
	var f60 := MotionMath.smooth_factor(1.0 / 60.0, 0.15)
	var two := 1.0 - (1.0 - f60) * (1.0 - f60)
	check_near(two, MotionMath.smooth_factor(1.0 / 30.0, 0.15), "compose")
	check_near(MotionMath.smooth_factor(0.016, 0.0), 1.0, "tau 0 = no smoothing")


func test_leaky_integrate_decays_to_zero() -> void:
	var y := 10.0
	for i in 600:
		y = MotionMath.leaky_integrate(y, 0.0, 1.0 / 60.0, 0.8)
	check(absf(y) < 0.01, "drift leaks away (%f)" % y)


func test_mean_direction() -> void:
	var s: Array[Vector3] = [Vector3(0, -9, 0), Vector3(0, -10, 0), Vector3.ZERO]
	check_v2(Vector2(MotionMath.mean_direction(s).y, 0), Vector2(-1, 0), "unit mean")
	var empty: Array[Vector3] = []
	check(MotionMath.mean_direction(empty) == Vector3.ZERO, "empty")
