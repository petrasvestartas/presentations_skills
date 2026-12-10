# Kepler’s equation

The orbit equation gives the distance for an angle. A mission needs the angle for a **time**, and that
step has no closed form.

## Three anomalies

- The **mean anomaly** $M$ grows evenly with time: $M = n\,(t - t_p)$ with the mean motion $n = \sqrt{\mu/a^{3}}$.
- The **eccentric anomaly** $E$ is an auxiliary angle on the circle drawn round the ellipse.
- The **true anomaly** $\nu$ is the angle the spacecraft is actually at.

They are linked by Kepler's equation and one geometric relation:

$$M = E - e\sin E, \qquad \tan\frac{\nu}{2} = \sqrt{\frac{1 + e}{1 - e}}\,\tan\frac{E}{2}.$$

Going from $\nu$ to time is direct. Going from time to $\nu$ means solving $M = E - e\sin E$ for $E$.

## Newton's method

With $f(E) = E - e\sin E - M$ and $f'(E) = 1 - e\cos E$, each step is

$$E_{k+1} = E_k - \frac{E_k - e\sin E_k - M}{1 - e\cos E_k}.$$

```python
from math import sin, cos, sqrt, atan2, radians, degrees

def eccentric_anomaly(M, e, tol=1e-12):
    """Solve Kepler's equation for E (radians), starting from E = M."""
    E = M
    for _ in range(50):
        step = (E - e * sin(E) - M) / (1 - e * cos(E))
        E -= step
        if abs(step) < tol:
            return E
    raise ValueError("Kepler's equation did not converge")

def true_anomaly(E, e):
    return 2 * atan2(sqrt(1 + e) * sin(E / 2), sqrt(1 - e) * cos(E / 2))

E = eccentric_anomaly(radians(30), 0.1)
print(degrees(E), degrees(true_anomaly(E, 0.1)))   # 33.13, 36.41
```

For $e = 0.1$ and $M = 30°$ the iteration settles after three steps at $E = 33.13°$, which is $\nu = 36.41°$.
The spacecraft is ahead of where uniform motion would put it, because it is still near periapsis and
moving fast.

| Step | $E$ for $e = 0.1$ | $E$ for $e = 0.7$ |
|------|-------------------|-------------------|
| 0    | 30.000°           | 30.000°           |
| 1    | 33.136°           | 80.925°           |
| 2    | 33.132°           | 68.200°           |
| 3    | 33.132°           | 66.901°           |
| 4    |                   | 66.888°           |

A more eccentric orbit needs more steps, and the first one overshoots badly.

### Exercise 1: forty minutes later

A satellite has $a = 8\,788$ km and $e = 0.1712$. Where is it 40 minutes after passing perigee, and how far
from the Earth's centre?

<details>
<summary>Solution</summary>

The period is 8 199 s, so $M = 360° \times 2400 / 8199 = 105.4°$. Newton's method gives $E = 114.3°$ and

$$\nu = 123.0°, \qquad r = a\,(1 - e\cos E) = 9\,408 \text{ km}.$$

It has covered 123° of its orbit in 29 % of its period.

</details>
