# Plane changes

Raising an orbit changes the *size* of the velocity. Tilting it changes the *direction*, and that turns
out to cost far more.

## The cost of turning

To rotate the velocity vector by an angle $\Delta i$ without changing its length, the burn is the base of
an isosceles triangle:

$$\Delta v = 2\,v\,\sin\frac{\Delta i}{2}.$$

The cost is proportional to the speed. So a plane change belongs where the spacecraft is **slowest**:
at apoapsis, as far out as possible.

| Where | Speed (km/s) | $\Delta v$ for 28.5° (km/s) |
|-------|--------------|-----------------------------|
| Circular orbit at 400 km | 7.669 | 3.775 |
| Geostationary orbit | 3.075 | 1.514 |

A launch from 28.5° north that turned its orbit in low Earth orbit would spend as much on the turn as on
the whole climb to geostationary height.

## Combining burns

Two burns at the same point can be merged into one. If the speed changes from $v_a$ to $v_b$ while the
direction turns by $\Delta i$, the law of cosines gives

$$\Delta v = \sqrt{v_a^{2} + v_b^{2} - 2\,v_a v_b \cos\Delta i}.$$

```python
from math import sqrt, sin, cos, radians

def plane_change(v, angle_deg):
    return 2 * v * sin(radians(angle_deg) / 2)

def combined(v_a, v_b, angle_deg):
    return sqrt(v_a**2 + v_b**2 - 2 * v_a * v_b * cos(radians(angle_deg)))

separate = (3.075 - 1.618) + plane_change(3.075, 28.5)
together = combined(1.618, 3.075, 28.5)
print(f"separate {separate:.3f} km/s, together {together:.3f} km/s")   # 2.970 and 1.824
```

At the top of the [transfer to geostationary orbit](01-hohmann.md), circularising and turning in one burn costs
1.82 km/s instead of 2.97 km/s. The triangle inequality guarantees the merged burn is never worse.

### Exercise 1: a small correction

A satellite on a circular orbit at 400 km must change its inclination by 1°. What does it cost? Compare
it with raising the orbit by 100 km.

<details>
<summary>Solution</summary>

$\Delta v = 2 \times 7.669 \times \sin 0.5° = 0.134$ km/s. A Hohmann transfer from 400 km to 500 km costs
about 0.056 km/s. One degree of tilt costs more than twice as much as 100 km of height.

</details>
