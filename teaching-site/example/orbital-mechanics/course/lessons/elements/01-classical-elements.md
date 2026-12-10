# The six classical elements

A position and a velocity are six numbers, and they change every second. The six **classical orbital
elements** describe the same orbit with five numbers that stay fixed and one that says where the
spacecraft is.

| Element | Symbol | Says |
|---------|--------|------|
| Semi-major axis | $a$ | how large the orbit is |
| Eccentricity | $e$ | how elongated it is |
| Inclination | $i$ | the tilt of its plane against the equator |
| Right ascension of the ascending node | $\Omega$ | where the orbit crosses the equator going north |
| Argument of periapsis | $\omega$ | where in the plane the closest point lies |
| True anomaly | $\nu$ | where the spacecraft is, measured from that point |

## From a state vector to elements

Three vectors carry everything: the angular momentum, the node line and the eccentricity vector, which
points to periapsis.

$$\mathbf{h} = \mathbf{r} \times \mathbf{v}, \qquad
\mathbf{n} = \hat{\mathbf{z}} \times \mathbf{h}, \qquad
\mathbf{e} = \frac{\mathbf{v} \times \mathbf{h}}{\mu} - \frac{\mathbf{r}}{r}.$$

Then

$$a = \left(\frac{2}{r} - \frac{v^{2}}{\mu}\right)^{-1}, \qquad \cos i = \frac{h_z}{h}, \qquad
\cos\Omega = \frac{n_x}{n}, \qquad \cos\omega = \frac{\mathbf{n}\cdot\mathbf{e}}{n\,e}, \qquad
\cos\nu = \frac{\mathbf{e}\cdot\mathbf{r}}{e\,r}.$$

An inverse cosine returns an angle between 0° and 180°, so each angle needs a quadrant check. The code
makes them explicit.

```python
import numpy as np

MU = 398600.4418  # km^3/s^2

def elements(r_vec, v_vec, mu=MU):
    """Classical elements (a in km, angles in degrees) from position (km) and velocity (km/s)."""
    r, v = np.linalg.norm(r_vec), np.linalg.norm(v_vec)
    h_vec = np.cross(r_vec, v_vec)
    n_vec = np.cross([0, 0, 1], h_vec)
    e_vec = np.cross(v_vec, h_vec) / mu - r_vec / r
    e, n = np.linalg.norm(e_vec), np.linalg.norm(n_vec)

    a = 1 / (2 / r - v**2 / mu)
    i = np.degrees(np.arccos(h_vec[2] / np.linalg.norm(h_vec)))
    raan = np.degrees(np.arctan2(n_vec[1], n_vec[0])) % 360
    argp = np.degrees(np.arccos(np.dot(n_vec, e_vec) / (n * e)))
    nu = np.degrees(np.arccos(np.dot(e_vec, r_vec) / (e * r)))
    if e_vec[2] < 0:                 # periapsis below the equator
        argp = 360 - argp
    if np.dot(r_vec, v_vec) < 0:     # flying towards periapsis
        nu = 360 - nu
    return a, e, i, raan, argp, nu

print(elements(np.array([-6045.0, -3490.0, 2500.0]), np.array([-3.457, 6.618, 2.533])))
```

For this state vector, a textbook example (Curtis, example 4.3), the result is $a = 8\,788$ km,
$e = 0.171$, $i = 153.2°$, $\Omega = 255.3°$, $\omega = 20.1°$ and $\nu = 28.4°$. An inclination above 90° means
the orbit is **retrograde**: the satellite moves against the Earth's rotation.

### Exercise 1: reading the elements

For the orbit above, find the heights of perigee and apogee and the period.

<details>
<summary>Solution</summary>

From [the last lesson](../two-body/02-kepler-laws.md), $r_p = a(1 - e) = 7\,283$ km and $r_a = a(1 + e) = 10\,293$ km: heights of
905 km and 3 915 km. The period is $T = 2\pi\sqrt{a^{3}/\mu} = 8\,199$ s, about 137 minutes.

</details>

### Exercise 2: the special cases

The function above divides by $n$ and by $e$. For which orbits does that fail, and which elements have no
meaning there?

<details>
<summary>Solution</summary>

For an **equatorial** orbit ($i = 0$) the node line has length $n = 0$: $\Omega$ is undefined, and $\omega$ is
measured from the x-axis instead. For a **circular** orbit $e = 0$: there is no periapsis, so $\omega$ and $\nu$ are
undefined, and the position is measured from the node instead.

</details>
