extends TestCase
## Drives MotionInput with injected sensor values (no hardware needed).

const G := 9.81
const DT := 1.0 / 60.0


func _make() -> MotionInput:
	var m := MotionInput.new()
	m.config = InputConfig.new()
	return m


func _tilted(roll_deg: float) -> Vector3:
	var t := deg_to_rad(roll_deg)
	return Vector3(G * sin(t), -G * cos(t), 0)


func _run(m: MotionInput, seconds: float) -> void:
	for i in int(seconds / DT):
		m.step(DT)


func test_waiting_then_unavailable_without_signal() -> void:
	var m := _make()
	m.inject(Vector3.ZERO)
	m.step(DT)
	check(m.health == MotionInput.Health.WAITING, "zero reading first means WAITING")
	_run(m, 2.0)
	check(m.health == MotionInput.Health.UNAVAILABLE, "unavailable after grace")
	m.free()


func test_accelerometer_fallback() -> void:
	var m := _make()
	m.inject(Vector3.ZERO, Vector3(0, -G, 0))
	_run(m, 0.2)
	check(m.health == MotionInput.Health.ACCEL_FALLBACK, "uses accel")
	m.free()


func test_calibration_sets_center_and_tilt_moves_aim() -> void:
	var m := _make()
	m.inject(_tilted(10.0))  # player's comfortable pose is already tilted 10°
	m.begin_calibration()
	var done := [false]
	m.calibration_finished.connect(func(ok: bool) -> void: done[0] = ok)
	_run(m, 1.2)
	check(done[0], "calibration finished")
	_run(m, 0.5)
	check(m.aim.length() < 0.02, "calibrated pose is centre (%s)" % m.aim)
	m.inject(_tilted(10.0 + m.config.max_tilt_x_deg))
	_run(m, 2.0)
	check(m.aim.x > 0.95, "full tilt reaches edge (%s)" % m.aim)
	m.free()


func test_recenter() -> void:
	var m := _make()
	m.inject(_tilted(0))
	_run(m, 0.2)
	m.inject(_tilted(15))
	_run(m, 1.0)
	check(m.aim.x > 0.3, "tilted aim")
	check(m.recenter(), "recenter ok")
	_run(m, 0.5)
	check(absf(m.aim.x) < 0.02, "recentered")
	m.free()


func test_calibration_fails_when_sensor_absent() -> void:
	var m := _make()
	m.inject(Vector3.ZERO)
	var result := [true]
	m.calibration_finished.connect(func(ok: bool) -> void: result[0] = ok)
	m.begin_calibration()
	_run(m, 2.0)
	check(not result[0], "reports failure")
	check(not m.is_calibrating(), "not stuck calibrating")
	m.free()
