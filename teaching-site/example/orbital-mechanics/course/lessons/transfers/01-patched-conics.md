# Patched conics

Between the planets a spacecraft feels the Sun, the planet it left and the planet it is going to. The
**patched-conic** method treats these one at a time: a two-body problem near each planet, another round the
Sun, joined where one influence gives way to the other.

## The sphere of influence

Round a planet of mass $m$ on an orbit of radius $a$ about the Sun of mass $M$, the planet dominates
within

$$r_\text{SOI} = a\left(\frac{m}{M}\right)^{2/5}.$$

| Planet | Distance from the Sun (AU) | $r_\text{SOI}$ (km) |
|--------|----------------------------|---------------------|
| Earth  | 1.000                      | 925 000             |
| Mars   | 1.524                      | 577 000             |

The Earth's sphere reaches 145 Earth radii, well past the Moon, and is still a point on the scale of
the solar system. That is why the patching works.

## Leaving on a hyperbola

Seen from the Sun, the journey to Mars is a [Hohmann transfer](../manoeuvres/01-hohmann.md) between two circular orbits. It
needs a speed 2.94 km/s above the Earth's own 29.78 km/s. Seen from the Earth, that is the speed left
over after escaping, the **hyperbolic excess speed** $v_\infty$. Its square is the launch energy
$C_3 = v_\infty^{2}$.

Energy on the escape hyperbola gives the speed needed at the parking orbit:

$$v_p = \sqrt{v_\infty^{2} + \frac{2\mu}{r_p}}, \qquad \Delta v = v_p - \sqrt{\frac{\mu}{r_p}}.$$

```python
from math import sqrt

MU_SUN, MU_EARTH = 1.32712440018e11, 398600.4418   # km^3/s^2
AU = 149597870.7                                   # km

def departure(r_planet, r_target, r_park, mu_planet=MU_EARTH):
    """Excess speed and departure burn (km/s) for a Hohmann transfer round the Sun."""
    a = (r_planet + r_target) / 2
    v_inf = abs(sqrt(MU_SUN * (2 / r_planet - 1 / a)) - sqrt(MU_SUN / r_planet))
    burn = sqrt(v_inf**2 + 2 * mu_planet / r_park) - sqrt(mu_planet / r_park)
    return v_inf, burn

print(departure(AU, 1.523679 * AU, 6378.137 + 400))   # (2.945, 3.569)
```

From a 400 km parking orbit, one burn of 3.57 km/s sends a spacecraft to Mars with $C_3 = 8.67$ km²/s².
It is less than the 3.85 km/s needed to reach geostationary orbit.

### Exercise 1: to Venus

Venus orbits at 0.7233 AU. Find the excess speed and the departure burn from the same parking orbit.
In which direction must the spacecraft leave?

<details>
<summary>Solution</summary>

`departure(AU, 0.723332 * AU, 6778.137)` gives $v_\infty = 2.50$ km/s and a burn of 3.46 km/s. Venus is closer
to the Sun, so the spacecraft must be *slower* than the Earth: it leaves backwards along the Earth's
orbit.

</details>
