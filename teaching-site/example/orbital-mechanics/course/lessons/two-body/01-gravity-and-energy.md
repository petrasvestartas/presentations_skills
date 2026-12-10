# Gravity and energy

A spacecraft of mass $m$ near a planet of mass $M \gg m$ feels one force that matters. Everything in this
course follows from it.

## The equation of motion

Newton's law of gravitation, written for the position vector $\mathbf{r}$ from the planet's centre to the
spacecraft, gives

$$\ddot{\mathbf{r}} = -\frac{\mu}{r^{3}}\,\mathbf{r}, \qquad \mu = GM.$$

The mass of the spacecraft has dropped out. Only the **gravitational parameter** $\mu$ of the planet is
left, and it is known far more precisely than $G$ or $M$ alone.

| Body  | $\mu$ (km³/s²)        | Mean radius (km) |
|-------|-----------------------|------------------|
| Earth | 398 600.4418          | 6 378.137 (equatorial) |
| Moon  | 4 902.8               | 1 737.4          |
| Mars  | 42 828.37             | 3 389.5          |
| Sun   | 1.327 124 4 × 10¹¹    | 695 700          |

## What is conserved

Two quantities stay constant along any orbit.

**Specific angular momentum.** $\mathbf{h} = \mathbf{r} \times \mathbf{v}$ is constant, so the motion stays in
one plane.

**Specific energy.** Kinetic plus potential energy per unit mass,

$$\varepsilon = \frac{v^{2}}{2} - \frac{\mu}{r} = -\frac{\mu}{2a},$$

depends only on the semi-major axis $a$ of the orbit. A bound orbit has $\varepsilon < 0$.

## The vis-viva equation

Rearranging the energy gives the speed at any distance:

$$v^{2} = \mu\left(\frac{2}{r} - \frac{1}{a}\right).$$

> This one line answers most first questions about an orbit. On a circular orbit $r = a$, so
> $v = \sqrt{\mu / r}$. For escape $a \to \infty$, so $v_\text{esc} = \sqrt{2\mu / r}$.

In code it is one function:

```python
from math import sqrt, pi

MU = 398600.4418    # km^3/s^2, Earth
R_EARTH = 6378.137  # km

def speed(r, a, mu=MU):
    """Speed in km/s at distance r (km) on an orbit with semi-major axis a (km)."""
    return sqrt(mu * (2 / r - 1 / a))

def period(a, mu=MU):
    """Orbital period in seconds."""
    return 2 * pi * sqrt(a**3 / mu)

r = R_EARTH + 400
print(f"{speed(r, r):.3f} km/s, {period(r) / 60:.1f} min")   # 7.669 km/s, 92.6 min
```

A satellite 400 km up travels at 7.67 km/s and goes round in about an hour and a half.

### Exercise 1: geostationary radius

A geostationary satellite goes round once per sidereal day, $T = 86\,164.1$ s. Find the radius of its orbit
and its height above the equator.

<details>
<summary>Solution</summary>

Invert the period, $T = 2\pi\sqrt{a^{3}/\mu}$:

$$a = \left(\mu\left(\frac{T}{2\pi}\right)^{2}\right)^{1/3} = 42\,164 \text{ km}.$$

The height is $42\,164 - 6\,378 = 35\,786$ km, and the speed there is $\sqrt{\mu/a} = 3.075$ km/s.

</details>

### Exercise 2: escape speed

Compute the escape speed from the surface of the Earth, the Moon and Mars, using the table above.

<details>
<summary>Solution</summary>

With $v_\text{esc} = \sqrt{2\mu/R}$: Earth 11.18 km/s, Moon 2.38 km/s, Mars 5.03 km/s.

```python
for name, mu, radius in [("Earth", 398600.4418, 6378.137), ("Moon", 4902.8, 1737.4), ("Mars", 42828.37, 3389.5)]:
    print(name, round(sqrt(2 * mu / radius), 2))
```

</details>
