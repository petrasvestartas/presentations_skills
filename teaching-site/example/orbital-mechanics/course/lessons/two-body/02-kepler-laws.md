# Kepler’s laws and the conic sections

Kepler found three laws by fitting Tycho Brahe's observations of Mars. With the
[equation of motion](01-gravity-and-energy.md) they are no longer laws but results.

## The orbit equation

Solving the equation of motion for the distance $r$ as a function of the angle $\theta$ gives

$$r = \frac{p}{1 + e\cos\theta}, \qquad p = \frac{h^{2}}{\mu} = a\,(1 - e^{2}).$$

This is a conic section with the planet at one focus. The angle $\theta$, measured from the closest point, is
the **true anomaly**; $e$ is the **eccentricity**.

![An ellipse with the planet at one focus, the semi-major axis a, the distance ae from centre to focus, and the radius r at true anomaly theta.](images/ellipse.svg)

The closest and farthest points are

$$r_p = a\,(1 - e), \qquad r_a = a\,(1 + e).$$

## Four shapes, one equation

| Orbit     | Eccentricity | Energy $\varepsilon$ | Semi-major axis |
|-----------|--------------|----------------------|-----------------|
| Circle    | $e = 0$      | negative             | $a = r$         |
| Ellipse   | $0 < e < 1$  | negative             | $a > 0$         |
| Parabola  | $e = 1$      | zero                 | infinite        |
| Hyperbola | $e > 1$      | positive             | $a < 0$         |

## The three laws

1. **Orbits are ellipses** with the central body at a focus: the orbit equation with $e < 1$.
2. **Equal areas in equal times.** The area swept per unit time is $\tfrac{1}{2}h$, and $h$ is constant.
3. **The square of the period grows as the cube of the size:**

$$T = 2\pi\sqrt{\frac{a^{3}}{\mu}}.$$

The third law does not contain $e$. A circle and a long thin ellipse with the same $a$ take the same time.

### Exercise 1: how round is a low orbit?

A space station has its perigee 400 km and its apogee 420 km above the ground. Find $a$ and $e$.

<details>
<summary>Hint</summary>

Add the Earth's radius, 6 378.137 km, to both heights before doing anything else.

</details>

<details>
<summary>Solution</summary>

$r_p = 6\,778.1$ km and $r_a = 6\,798.1$ km, so

$$a = \frac{r_p + r_a}{2} = 6\,788.1 \text{ km}, \qquad e = \frac{r_a - r_p}{r_a + r_p} = 0.0015.$$

A 20 km difference in height is an eccentricity of about one part in 700.

</details>
