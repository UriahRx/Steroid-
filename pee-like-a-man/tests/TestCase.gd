class_name TestCase
extends RefCounted
## Minimal assertion base. Each test file extends this and defines test_* methods.

var failures: Array[String] = []
var _current := ""


func check(cond: bool, msg: String) -> void:
	if not cond:
		failures.append("%s: %s" % [_current, msg])


func check_near(a: float, b: float, msg: String, eps: float = 1e-3) -> void:
	check(absf(a - b) <= eps, "%s (got %f, want %f)" % [msg, a, b])


func check_v2(a: Vector2, b: Vector2, msg: String, eps: float = 1e-3) -> void:
	check(a.distance_to(b) <= eps, "%s (got %s, want %s)" % [msg, a, b])
