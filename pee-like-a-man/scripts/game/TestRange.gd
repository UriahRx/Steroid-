extends Node3D
## Phase 0 first-person test range: a cartoon toilet as a big fixed target, a moving
## landing marker + 2D reticle, Motion/Touch switch, recenter, hold-to-pee preview arc
## and Pause. Measures "time to first on-target hold" for the Gate 0 usability test.
## Real droplet physics and scoring are Phase 1 (StreamEmitter / CollisionScorer).

const CONFIG_PATH := "res://resources/balancing/test_range.tres"

var cfg: TestRangeConfig
var camera: Camera3D
var marker: MeshInstance3D
var stream_mesh: ImmediateMesh
var stream_instance: MeshInstance3D

var hud: CanvasLayer
var reticle: Control
var hold: HoldButton
var pad: AimPad
var debug_panel: SensorDebugPanel
var top_label: Label
var stats_label: Label
var mode_btn: Button
var warning: PanelContainer
var countdown_label: Label
var pause_layer: Control

var landing := Vector3.ZERO
var on_target := false
var countdown_left := 0.0
var play_time := 0.0
var hold_time := 0.0
var on_target_hold_time := 0.0
var _streak := 0.0
var first_hit_time := -1.0


func _ready() -> void:
	cfg = load(CONFIG_PATH) as TestRangeConfig
	if cfg == null:
		cfg = TestRangeConfig.new()
	_build_world()
	_build_hud()
	GameManager.state_changed.connect(_on_state_changed)
	if GameManager.state != GameManager.State.COUNTDOWN:
		GameManager.reset()
		GameManager.transition(GameManager.State.CALIBRATING)
		GameManager.transition(GameManager.State.COUNTDOWN)
	countdown_left = cfg.countdown_sec


# --- World -----------------------------------------------------------------

func _mat(c: Color, rough: float = 0.6) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m


func _mesh(mesh: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	add_child(mi)
	return mi


func _build_world() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = UiKit.SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.85, 0.9, 0.95)
	env.ambient_light_energy = 0.6
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-55, 25, 0)
	sun.light_energy = 1.1
	add_child(sun)

	camera = Camera3D.new()
	camera.position = Vector3(0, 1.55, 0.15)
	camera.fov = 70
	add_child(camera)
	camera.look_at(Vector3(0, 0.3, -1.6))

	var floor_mesh := PlaneMesh.new()
	floor_mesh.size = Vector2(4, 5)
	_mesh(floor_mesh, _mat(Color("#EDE6D6")), Vector3(0, 0, -1.5))
	var wall := BoxMesh.new()
	wall.size = Vector3(4, 2.6, 0.1)
	_mesh(wall, _mat(UiKit.MINT.lightened(0.45)), Vector3(0, 1.3, -2.4))

	# Cartoon toilet built from primitives (no imported assets).
	var white := _mat(Color.WHITE, 0.25)
	var bowl := CylinderMesh.new()
	bowl.top_radius = cfg.target_radius
	bowl.bottom_radius = cfg.target_radius * 0.65
	bowl.height = cfg.target_center.y
	_mesh(bowl, white, Vector3(cfg.target_center.x, cfg.target_center.y * 0.5, cfg.target_center.z))
	var water := CylinderMesh.new()
	water.top_radius = cfg.target_radius * 0.85
	water.bottom_radius = cfg.target_radius * 0.85
	water.height = 0.01
	_mesh(water, _mat(UiKit.MINT, 0.1), cfg.target_center + Vector3(0, 0.005, 0))
	var tank := BoxMesh.new()
	tank.size = Vector3(0.5, 0.45, 0.2)
	_mesh(tank, white, cfg.target_center + Vector3(0, 0.2, -cfg.target_radius - 0.12))

	var ring := TorusMesh.new()
	ring.inner_radius = 0.05
	ring.outer_radius = 0.075
	var mm := _mat(UiKit.YELLOW)
	mm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	marker = _mesh(ring, mm, cfg.target_center)

	stream_mesh = ImmediateMesh.new()
	var sm := _mat(UiKit.YELLOW.lightened(0.3))
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	stream_instance = _mesh(stream_mesh, sm, Vector3.ZERO)


# --- HUD -------------------------------------------------------------------

func _build_hud() -> void:
	hud = CanvasLayer.new()
	hud.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(hud)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(root)

	reticle = Control.new()
	reticle.mouse_filter = Control.MOUSE_FILTER_IGNORE
	reticle.set_anchors_preset(Control.PRESET_FULL_RECT)
	reticle.draw.connect(_draw_reticle)
	root.add_child(reticle)

	var m := MarginContainer.new()
	m.set_anchors_preset(Control.PRESET_FULL_RECT)
	m.mouse_filter = Control.MOUSE_FILTER_IGNORE
	UiKit.apply_safe_area(root, m, 24)
	root.add_child(m)
	var v := UiKit.vbox(16)
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	m.add_child(v)

	var top := UiKit.hbox(16)
	var pause_btn := UiKit.button("II", UiKit.WHITE, 40)
	pause_btn.custom_minimum_size = Vector2(UiKit.MIN_TOUCH, UiKit.MIN_TOUCH)
	pause_btn.pressed.connect(GameManager.pause)
	top.add_child(pause_btn)
	top_label = UiKit.label("", 40)
	top_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(top_label)
	mode_btn = UiKit.button("", UiKit.MINT, 30)
	mode_btn.pressed.connect(AimController.toggle_mode)
	top.add_child(mode_btn)
	v.add_child(top)

	stats_label = UiKit.label("", 32)
	v.add_child(stats_label)

	warning = PanelContainer.new()
	warning.add_theme_stylebox_override("panel", UiKit.box(UiKit.DANGER, 20))
	var wv := UiKit.vbox(8)
	wv.add_child(UiKit.label("Motion input unavailable — switch to Touch", 30, UiKit.WHITE))
	var to_touch := UiKit.button("Use Touch", UiKit.WHITE, 30)
	to_touch.pressed.connect(AimController.set_mode.bind(AimController.Mode.TOUCH))
	wv.add_child(to_touch)
	warning.add_child(wv)
	v.add_child(warning)

	pad = AimPad.new()
	pad.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(pad)
	debug_panel = SensorDebugPanel.new()
	debug_panel.visible = SaveService.get_setting("show_debug")
	pad.add_child(debug_panel)

	countdown_label = UiKit.label("", 160, UiKit.INK)
	countdown_label.set_anchors_preset(Control.PRESET_FULL_RECT)
	countdown_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	countdown_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pad.add_child(countdown_label)

	var row := UiKit.hbox(16)
	var recenter := UiKit.button("RECENTER", UiKit.WHITE, 32)
	recenter.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	recenter.pressed.connect(AimController.recenter)
	row.add_child(recenter)
	var dbg := UiKit.button("DEBUG", UiKit.WHITE, 32)
	dbg.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dbg.pressed.connect(_toggle_debug)
	row.add_child(dbg)
	v.add_child(row)

	hold = HoldButton.new()
	hold.hold_ended.connect(_on_hold_ended)
	v.add_child(hold)
	pad.hold_button = hold

	_build_pause(root)


func _build_pause(root: Control) -> void:
	pause_layer = ColorRect.new()
	(pause_layer as ColorRect).color = Color(UiKit.INK, 0.75)
	pause_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	pause_layer.visible = false
	root.add_child(pause_layer)
	var c := CenterContainer.new()
	c.set_anchors_preset(Control.PRESET_FULL_RECT)
	pause_layer.add_child(c)
	var v := UiKit.vbox(28)
	v.custom_minimum_size = Vector2(520, 0)
	c.add_child(v)
	v.add_child(UiKit.label("Paused", 80, UiKit.WHITE))
	for spec in [["Resume", UiKit.YELLOW, GameManager.resume], ["Recalibrate", UiKit.MINT, _recalibrate],
			["Home", UiKit.WHITE, SceneRouter.goto.bind("home")]]:
		var b := UiKit.button(spec[0], spec[1], 48, 130)
		b.pressed.connect(spec[2])
		v.add_child(b)


func _toggle_debug() -> void:
	debug_panel.visible = not debug_panel.visible
	SaveService.set_setting("show_debug", debug_panel.visible)


func _recalibrate() -> void:
	GameManager.transition(GameManager.State.CALIBRATING)
	SceneRouter.goto("calibration")


func _on_state_changed(_from: int, to: int) -> void:
	pause_layer.visible = (to == GameManager.State.PAUSED)
	if to == GameManager.State.PAUSED:
		hold.release()
		pad.release()


func _on_hold_ended() -> void:
	_streak = 0.0


# --- Loop ------------------------------------------------------------------

func _process(delta: float) -> void:
	var s := GameManager.state
	if s == GameManager.State.COUNTDOWN:
		countdown_left -= delta
		countdown_label.text = str(ceili(countdown_left)) if countdown_left > 0.0 else ""
		if countdown_left <= 0.0:
			GameManager.transition(GameManager.State.PLAYING)
	else:
		countdown_label.text = ""

	landing = AimController.landing_point(AimController.aim, cfg.lateral_range, cfg.near_distance, cfg.far_distance, cfg.target_center.y)
	var flat := Vector2(landing.x - cfg.target_center.x, landing.z - cfg.target_center.z)
	on_target = flat.length() <= cfg.target_radius
	marker.position = landing

	var playing := s == GameManager.State.PLAYING
	var peeing := playing and hold.holding
	if playing:
		play_time += delta
	if peeing:
		hold_time += delta
		if on_target:
			on_target_hold_time += delta
			_streak += delta
			if first_hit_time < 0.0 and _streak >= cfg.first_hit_hold_sec:
				first_hit_time = play_time
		else:
			_streak = 0.0
	_draw_stream(peeing)

	var motion := AimController.mode == AimController.Mode.MOTION
	warning.visible = motion and AimController.motion.health == MotionInput.Health.UNAVAILABLE
	mode_btn.text = AimController.mode_name()
	top_label.text = "%05.1fs" % play_time
	var pct := 100.0 * on_target_hold_time / hold_time if hold_time > 0.0 else 0.0
	stats_label.text = "ON TARGET %d%%   first hit: %s" % [roundi(pct), ("%.1fs" % first_hit_time) if first_hit_time >= 0.0 else "—"]
	reticle.queue_redraw()


func _draw_stream(active: bool) -> void:
	stream_mesh.clear_surfaces()
	if not active:
		return
	# Visual-only parabola from the abstract nozzle to the landing point.
	var a := cfg.nozzle_position
	var b := landing
	var lift := 0.25 + 0.15 * absf(b.z - a.z)
	stream_mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	var steps := 16
	var right := Vector3(0.02, 0, 0)
	for i in steps + 1:
		var t := float(i) / steps
		var p := a.lerp(b, t) + Vector3(0, lift * 4.0 * t * (1.0 - t), 0)
		stream_mesh.surface_add_vertex(p - right)
		stream_mesh.surface_add_vertex(p + right)
	stream_mesh.surface_end()


func _draw_reticle() -> void:
	if camera == null or camera.is_position_behind(landing):
		return
	var p := camera.unproject_position(landing)
	var col := UiKit.JUNGLE if on_target else UiKit.DANGER
	reticle.draw_arc(p, 34, 0, TAU, 32, UiKit.INK, 8)
	reticle.draw_arc(p, 34, 0, TAU, 32, col, 4)
	for d in [Vector2.RIGHT, Vector2.LEFT, Vector2.UP, Vector2.DOWN]:
		reticle.draw_line(p + d * 14, p + d * 50, col, 4)
