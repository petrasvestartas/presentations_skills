# Launch windows

A transfer orbit reaches the orbit of Mars at one point. Mars has to be there when the spacecraft
arrives, so the launch date is not free.

## The phase angle

The Hohmann transfer to Mars takes half the period of the transfer ellipse:

$$t = \pi\sqrt{\frac{a_t^{3}}{\mu_\odot}} = 258.9 \text{ days}.$$

In that time the spacecraft sweeps 180° round the Sun, and Mars, with a period of 687.0 days, sweeps
$360° \times 258.9 / 687.0 = 135.7°$. At launch Mars must therefore be ahead of the Earth by the
**phase angle**

$$\phi = 180° - 360°\,\frac{t}{T_\text{Mars}} = 44.3°.$$

## How often it happens

The Earth gains on Mars at the difference of their angular rates. The same geometry returns after one
**synodic period**:

$$\frac{1}{T_\text{syn}} = \frac{1}{T_\text{Earth}} - \frac{1}{T_\text{Mars}}
\quad\Longrightarrow\quad T_\text{syn} = 779.9 \text{ days}.$$

```python
from math import pi, sqrt

MU_SUN = 1.32712440018e11   # km^3/s^2
AU = 149597870.7            # km
DAY = 86400.0

def window(r1_au, r2_au, T1_days, T2_days):
    """Flight time (days), phase angle at launch (degrees) and time between windows (days)."""
    a = (r1_au + r2_au) / 2 * AU
    flight = pi * sqrt(a**3 / MU_SUN) / DAY
    phase = 180 - 360 * flight / T2_days
    return flight, phase, 1 / abs(1 / T1_days - 1 / T2_days)

print(window(1.0, 1.523679, 365.256, 686.980))   # (258.9, 44.3, 779.9)
```

A window to Mars opens every 780 days, about 26 months. Real missions leave within a few weeks of it:
the orbits are neither circular nor in one plane, so the best date and the energy needed change from
one window to the next.

### Exercise 1: Venus

Venus has a period of 224.7 days at 0.7233 AU. Find the flight time, the phase angle and the time
between windows. What does the sign of the phase angle mean?

<details>
<summary>Solution</summary>

`window(1.0, 0.723332, 365.256, 224.701)` gives a flight of 146.1 days, a phase angle of −54.0° and a synodic
period of 583.9 days. The negative angle means Venus must be **behind** the Earth at launch: it moves
faster and catches up during the flight.

</details>
