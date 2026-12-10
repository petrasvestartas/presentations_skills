# The Hohmann transfer

To move between two circular orbits in the same plane, the cheapest two-burn path is half an ellipse
that touches both. Walter Hohmann published it in 1925, decades before anything flew it.

![A Hohmann transfer: a burn on the inner orbit of radius r1 starts a transfer ellipse, and a second burn at its far point makes the orbit circular at radius r2.](images/hohmann.svg)

## Two burns

The transfer ellipse has its periapsis on the inner orbit and its apoapsis on the outer one, so

$$a_t = \frac{r_1 + r_2}{2}.$$

Both burns follow from the [vis-viva equation](../two-body/01-gravity-and-energy.md), as the difference between the
speed on the ellipse and the speed on the circle at the same point:

$$\Delta v_1 = \sqrt{\mu\left(\frac{2}{r_1} - \frac{1}{a_t}\right)} - \sqrt{\frac{\mu}{r_1}}, \qquad
\Delta v_2 = \sqrt{\frac{\mu}{r_2}} - \sqrt{\mu\left(\frac{2}{r_2} - \frac{1}{a_t}\right)}.$$

The coast between them takes half the period of the ellipse:

$$t = \pi\sqrt{\frac{a_t^{3}}{\mu}}.$$

```python
from math import sqrt, pi

MU = 398600.4418  # km^3/s^2

def hohmann(r1, r2, mu=MU):
    """Both burns (km/s) and the coasting time (s) between circular orbits r1 and r2 (km)."""
    a = (r1 + r2) / 2
    dv1 = sqrt(mu * (2 / r1 - 1 / a)) - sqrt(mu / r1)
    dv2 = sqrt(mu / r2) - sqrt(mu * (2 / r2 - 1 / a))
    return dv1, dv2, pi * sqrt(a**3 / mu)

dv1, dv2, t = hohmann(6378.137 + 400, 42164.17)
print(f"{dv1:.3f} + {dv2:.3f} = {dv1 + dv2:.3f} km/s, {t / 3600:.2f} h")
```

## From 400 km to geostationary orbit

| Step | Speed before (km/s) | Speed after (km/s) | $\Delta v$ (km/s) |
|------|---------------------|--------------------|-------------------|
| Burn 1, at 400 km | 7.669 | 10.066 | 2.397 |
| Coast, 5 h 17 min | 10.066 | 1.618 | |
| Burn 2, at 35 786 km | 1.618 | 3.075 | 1.456 |
| **Total** | | | **3.854** |

Both burns speed the spacecraft up, yet it ends slower than it started. The energy went into height.

### Exercise 1: to GPS altitude

GPS satellites fly on circular orbits of radius 26 562 km. Compute both burns and the coasting time
from a 400 km parking orbit.

<details>
<summary>Solution</summary>

`hohmann(6778.137, 26561.76)` gives $\Delta v_1 = 2.011$ km/s and $\Delta v_2 = 1.404$ km/s, a total of 3.415 km/s,
after a coast of 2.97 hours.

</details>

### Exercise 2: is it always the cheapest?

For which ratio $r_2 / r_1$ does a three-burn path beat the Hohmann transfer? Look up the *bi-elliptic
transfer* and state the limit.

<details>
<summary>Solution</summary>

A bi-elliptic transfer first flies out beyond the target, then comes back. It can be cheaper once
$r_2 / r_1 > 11.94$, and it always is beyond 15.58, at the price of a much longer flight.
Geostationary orbit from 400 km has a ratio of 6.2, so the Hohmann transfer wins.

</details>
