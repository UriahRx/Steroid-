extends TestCase


func test_shape_aim_sensitivity_invert_clamp() -> void:
	var AC: GDScript = load("res://scripts/input/AimController.gd")
	check_v2(AC.shape_aim(Vector2(0.5, 0.5), 1.0, false, false), Vector2(0.5, 0.5), "identity")
	check_v2(AC.shape_aim(Vector2(0.5, -0.2), 1.0, true, true), Vector2(-0.5, 0.2), "invert")
	check_v2(AC.shape_aim(Vector2(0.8, 0.1), 1.5, false, false), Vector2(1.0, 0.15), "clamp")


func test_landing_point() -> void:
	var AC: GDScript = load("res://scripts/input/AimController.gd")
	var p: Vector3 = AC.landing_point(Vector2.ZERO, 0.9, 0.7, 2.5, 0.4)
	check_near(p.z, -1.6, "centre depth")
	check_near(p.y, 0.4, "plane height")
	p = AC.landing_point(Vector2(1, 1), 0.9, 0.7, 2.5, 0.4)
	check_near(p.x, 0.9, "right edge")
	check_near(p.z, -2.5, "far edge")


func test_touch_drag() -> void:
	var t := TouchInput.new()
	t.config = InputConfig.new()
	t.feed_drag(Vector2(72, -72), 720.0)  # right & up by 10% of width
	check_v2(t.aim, Vector2(0.25, 0.25), "gain 2.5")
	t.feed_drag(Vector2(10000, 10000), 720.0)
	check_v2(t.aim, Vector2(1, -1), "clamped")
	t.recenter()
	check_v2(t.aim, Vector2.ZERO, "recenter")
	t.free()
