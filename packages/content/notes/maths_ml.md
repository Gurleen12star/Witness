# 4

tasks: pb-solve-2x2 pb-gauss

## 12 | Equations as a matrix

Two shops sell pens and books. Asha pays 5 rupees for 2 pens and 1 book, Dev pays 10 for 1 pen and 3 books (in tens of rupees). What does each cost? Two sentences, two unknowns: a **linear system**.

$ A x = b | A holds how many of each, x the prices, b what was paid.

```run Change the second bill to 4 pens and 2 books for 10. Why does it fail now?
import numpy as np

A = np.array([[2.0, 1.0], [1.0, 3.0]])
b = np.array([5.0, 10.0])
print(np.linalg.solve(A, b))
print(np.linalg.det(A))
```

Each row is a line in the plane, and the answer is the point where the lines cross. That picture also shows what can go wrong:

- **They cross once**: one answer. The determinant isn't 0.
- **They're parallel**: no answer. The two bills contradict each other.
- **They're the same line**: endlessly many. The second bill told you nothing new.

By hand, you remove one unknown: take half of row 1 from row 2, and row 2 holds only books. That's **Gaussian elimination**, and a computer does the same for a thousand unknowns.

> Don't work out the inverse to solve a system. `np.linalg.solve` is quicker and loses fewer digits than `np.linalg.inv(A) @ b`.

? The determinant of A is 0. What do you know about A x = b?

- There's no answer or endlessly many, never exactly one

* x is 0
* b must be 0
* The answer is negative
  = The rows point the same way. The lines are parallel or the same.

## 11 | Inverse and rank

A matrix does something to space. Its **inverse** undoes it: turn left by 30°, turn right by 30°. If a matrix presses the plane flat onto a line, nothing can undo that, since many points landed on the same spot.

**Rank** says how many directions survive. A 3 × 3 matrix of rank 2 squeezes space onto a plane.

```run Replace the third column by random numbers. What's the rank now?
import numpy as np

height_cm = np.array([150.0, 160, 172, 181])
weight = np.array([50.0, 58, 70, 77])
X = np.column_stack([height_cm, weight, height_cm / 2.54])
print(np.linalg.matrix_rank(X))
```

Three columns, but only rank 2: height in inches is height in centimetres once more.

### Why it matters in ML

Linear regression has to solve a system with your columns in it. If one column can be made from others, there are endlessly many best weights: +5 on centimetres and −5 on inches cancel each other. The predictions stay fine, and the weights mean nothing. That's **collinearity**.

- One-hot columns for _all_ categories together with a constant column: they add up to 1, so one is too many.
- A total next to all its parts.

Cures: drop a column, or add a small penalty (ridge), which picks the smallest weights among the equal ones.

? A table holds `men`, `women` and `total`. What's its rank at most?

- 2

* 3
* 1
* 0
  = `total` is the sum of the other two, so it adds no new direction.

# 5

tasks: pb-power-iteration pb-pca-first

## 12 | Directions that stay

Most vectors turn when a matrix acts on them. A few special ones only get longer or shorter. They're the **eigenvectors**, and the factor is their **eigenvalue**.

$ A v = λ v

```run Try the vector (1, 0). Does it keep its direction?
import numpy as np

A = np.array([[2.0, 1.0], [1.0, 2.0]])
for v in ([1.0, 1.0], [1.0, -1.0]):
    print(v, "->", A @ v)
values, vectors = np.linalg.eigh(A)
print(values)
```

Along (1, 1) the matrix stretches by 3, along (1, −1) by 1. Know these two directions and you know everything it does.

~ matrix-transform | Find a direction that doesn't turn | What a matrix does to the plane

Why care? Apply the same matrix again and again, and every vector turns towards the direction with the largest eigenvalue. Google's first ranking of web pages was such a direction: where does somebody end up who clicks on links forever? And a recurrent network that multiplies by the same matrix 100 times explodes if the largest eigenvalue is above 1, and forgets if it's below.

? A matrix has the eigenvalues 3 and 0. What does it do to the plane?

- It presses it flat onto a line

* It turns it by 90°
* It leaves it as it is
* It mirrors it
  = Everything along the second direction becomes 0. Only a line is left, and there's no inverse.

## 13 | PCA: fewer columns, little lost

You measured 30 things about each student, and many say nearly the same. **PCA** finds new axes: the first lies where the data spreads most, the second at a right angle to it where the rest spreads most, and so on. Keep the first few, and drop the others.

```run Keep 1 component. How much of the spread do you keep?
import numpy as np

rng = np.random.default_rng(0)
hours = rng.normal(5, 2, 200)
X = np.column_stack([hours, 10 * hours + rng.normal(0, 4, 200), rng.normal(0, 1, 200)])
Z = (X - X.mean(axis=0)) / X.std(axis=0)
values, vectors = np.linalg.eigh(np.cov(Z.T))
share = values[::-1] / values.sum()
print(share.round(2))
```

Three columns, and two directions hold nearly everything.

: Centre and scale | Otherwise the column with the largest unit wins.
: Covariance | How columns move together.
: Eigenvectors | The new axes, sorted by eigenvalue.
: Project | Multiply the data by the axes you keep.

~ pca | Turn the line until the spread along it is largest | The first principal component

! PCA never looks at your target. A direction with little spread may be exactly the one that decides. And fit it on the training data only, like every step that learns from data.

? Why scale the columns before PCA?

- Otherwise the axis simply follows the column with the largest numbers

* PCA needs values between 0 and 1
* It makes the matrix square
* It removes missing values
  = Income in rupees spreads by thousands, age by tens. Without scaling, “most spread” only means “largest unit”.

# 6

tasks: pb-numeric-slope

## 11 | How much does it move?

A **derivative** answers one question: if I push the input a little, how much does the output move? Drive at 60 km an hour, and each extra minute adds 1 km. The speed is the derivative of the distance.

```run Make h smaller: 0.1, 0.001. Where does the slope settle?
def area(side):
    return side**2

side, h = 5.0, 0.5
print((area(side + h) - area(side)) / h)
print((area(side + h) - area(side - h)) / (2 * h))
```

The slope of side² at 5 is 10: make the square 1 mm wider, and it gains about 10 mm² for each millimetre. The second line looks at both sides and is far closer.

~ derivative | Find the place where the slope is 0 | The slope at a point

A few rules cover nearly everything in ML:

- xⁿ has the slope n · xⁿ⁻¹
- eˣ has the slope eˣ: it grows as fast as it's large
- ln x has the slope 1/x
- the slope of a sum is the sum of the slopes

### Where it's 0

At the bottom of a valley, the slope is 0. So “find the best” becomes “find where the slope is 0”. It's also 0 on a hilltop, so look which way it bends.

? The loss has the slope −4 at your weight. What should you do?

- Make the weight larger

* Make it smaller
* Leave it: that's the lowest point
* Start again
  = A negative slope means the loss falls when the weight grows.

## 11 | Sensitivity in real decisions

A shop owner asks: “What if I raise the price by 1 rupee?” That's a derivative with money on it.

```run Find the price at which one more rupee changes nothing.
def profit(price):
    sold = 200 - 4 * price
    return (price - 10) * sold

for price in (20, 30, 40):
    slope = (profit(price + 0.01) - profit(price - 0.01)) / 0.02
    print(price, profit(price), round(slope))
```

At 20 rupees, one more brings about 80. At 40, it costs 80. In between lies the best price, where the slope is 0.

**Second derivative**: how the slope itself changes. Positive is a valley, negative a hill. It also tells how careful a step must be: in a sharply bent valley, a long step jumps over the bottom.

> When nobody gives you a formula, you can still measure: nudge one input, look at the output. That's how you ask a trained model which of its inputs matter around one case.

### What a slope doesn't say

It holds **here**. A slope of 80 a rupee at price 20 doesn't mean 10 rupees more bring 800. The further you go, the less the straight line fits.

? Slope +80 per rupee at price 20. What do you earn with 20 more rupees?

- It can't be said from the slope at 20 alone

* 1,600 more
* 80 more
* Nothing
  = The slope changes on the way. Here, 40 rupees bring exactly as much as 20.

# 7

tasks: pb-chain-rule pb-project

## 12 | Many slopes at once

A model has many weights. For each, ask: if I push only this one, how does the loss move? These are **partial derivatives**, and all of them together, as a vector, are the **gradient**. It points where the loss rises fastest, so you walk against it.

```run Walk three more steps. Does the loss keep falling?
import numpy as np

def loss(w):
    return (w[0] - 3) ** 2 + 2 * (w[1] + 1) ** 2

def gradient(w):
    return np.array([2 * (w[0] - 3), 4 * (w[1] + 1)])

w = np.array([0.0, 0.0])
for _ in range(3):
    w = w - 0.1 * gradient(w)
    print(w.round(2), round(loss(w), 3))
```

On a map with lines of equal height, the gradient always stands at a right angle to the line. Along the line nothing changes; straight across it, everything does.

### Where it's 0 but not good

With many weights, a flat place is rarely a valley in _every_ direction. Far more often it's a **saddle**: down one way, up another. That sounds bad and is good news: from a saddle, there's always a way down.

? The gradient is (0, 5). Which weight should change?

- Only the second, and downwards

* Only the first
* Both equally
* None
  = A slope of 0 says that pushing the first weight changes nothing right now.

## 13 | The chain rule

Price drives demand, demand drives profit. If 1 rupee more loses 4 customers, and 1 customer brings 10 rupees, then 1 rupee more loses 40. Along a chain, **slopes multiply**.

$ dL/dx = dL/dy · dy/dx

```run Change the middle function to y**3 and its slope to 3 * y**2.
x = 2.0
y = 3 * x + 1          # slope 3
loss = y**2            # slope 2y
print(2 * y * 3)

h = 1e-6
f = lambda x: (3 * x + 1) ** 2
print((f(x + h) - f(x - h)) / (2 * h))
```

If something acts along **two** ways, add the slopes of both. That happens in a network all the time: one neuron feeds all neurons of the next layer.

### Why go backwards?

A network has a million weights and one loss. Start at the loss, and one walk back through the layers gives all million slopes, since each layer uses what the layer after it has worked out already. Going forwards, you'd need one walk for each weight. That's **backpropagation**: the chain rule in a clever order.

~ backprop | Follow the slope of one weight back from the loss | Slopes on their way back

? Ten layers each have the slope 0.25. What reaches the first one?

- About a millionth: 0.25¹⁰

* 2.5
* 0.25
* 0.025
  = Slopes multiply. That's how gradients vanish, and why activations with a slope near 1 changed the field.

# 9

tasks: pb-log-sum-exp

## 13 | Slopes of whole vectors

With a table X and weights w, you could write a slope for each weight. It's shorter to write all of them in one line. For the mean squared error of linear regression:

$ L(w) = ‖Xw − y‖² / n, gradient = 2 Xᵀ(Xw − y) / n

```run Check the third weight as well with a small nudge.
import numpy as np

rng = np.random.default_rng(1)
X, y, w = rng.normal(size=(50, 3)), rng.normal(size=50), rng.normal(size=3)
loss = lambda w: ((X @ w - y) ** 2).mean()
gradient = 2 * X.T @ (X @ w - y) / len(y)
nudge = np.array([1e-5, 0, 0])
print(gradient.round(4))
print(round((loss(w + nudge) - loss(w - nudge)) / 2e-5, 4))
```

Read it in words. `Xw − y` is how far off each row is. `Xᵀ` times that asks for each column: do my large values go along with the misses? If so, that weight has to change.

### Let the shapes help you

The gradient has the shape of the thing you change. w has 3 numbers, so the gradient has 3. X is 50 × 3, the misses have 50, and only `Xᵀ @ misses` gives 3. When you've forgotten a formula, the shapes nearly always lead you back to it.

? X is 100 × 8 and the misses have 100 numbers. Which product gives the gradient's shape?

- Xᵀ @ misses, with 8 numbers

* X @ misses
* misses @ misses
* Xᵀ @ X
  = 8 weights need 8 slopes. (8 × 100) times (100) gives 8.

## 13 | Best weights in one go

For linear regression, set the gradient to 0 and solve:

$ XᵀX w = Xᵀy | The normal equations

```run Add a penalty: np.linalg.solve(X.T @ X + 10 * np.eye(2), X.T @ y).
import numpy as np

hours = np.array([1.0, 2, 3, 4, 5])
marks = np.array([32.0, 41, 48, 61, 70])
X = np.column_stack([np.ones(5), hours])
w = np.linalg.solve(X.T @ X, X.T @ marks)
print(w.round(2))
print((X.T @ (marks - X @ w)).round(6))
```

The last line shows what “best” means: what's left over stands at a right angle to every column. There's nothing in it that the columns could still explain.

### Then why gradient descent?

- With a million columns, XᵀX has 10¹² entries.
- As soon as there's a bend in the model, such as a sigmoid, no such formula exists.
- Descent also works in small batches, for data that never fits into memory.

### The Hessian

The table of second slopes tells how the valley bends in each direction. If one direction is 1,000 times steeper than another, descent zigzags down a narrow canyon. That's why scaling the columns makes training quicker, and why momentum and Adam help.

? Why scale the inputs before gradient descent?

- The valley becomes rounder, so one learning rate suits all directions

* Otherwise the gradient is wrong
* It makes the loss smaller at the start
* It removes the need for a learning rate
  = Inputs of very different size make a long narrow valley. The best point is the same, but the way there is slow.

# 10 | Information: Bits, Surprise and Entropy | The maths behind cross-entropy, decision trees and compression.

tasks: pb-label-smooth

## 12 | How surprised are you?

“The sun rose today” tells you nothing. “It snowed in Chennai” tells you a lot. The rarer the event, the larger the surprise. Information measures it in **bits**:

$ surprise = −log₂ p

An event with a chance of ½ has 1 bit: one yes/no question. A chance of ⅛ has 3.

```run What's the entropy when one outcome is certain: [1.0, 0.0]? Skip zeros.
from math import log2

def entropy(chances):
    return sum(-p * log2(p) for p in chances if p > 0)

print(entropy([0.5, 0.5]))
print(round(entropy([0.9, 0.1]), 3))
print(entropy([0.25] * 4))
```

**Entropy** is the average surprise. It's largest when all outcomes are equally likely, and 0 when you know beforehand.

~ entropy | Find the chances with the largest entropy | Average surprise

A decision tree uses exactly this: before a question, the labels are mixed and entropy is high. A good question sorts them, and entropy falls. The fall is the **information gain**.

? Which coin has the highest entropy?

- A fair one

* One that shows heads 90% of the time
* One with two heads
* All have the same
  = With a fair coin, every throw is as surprising as it can be: 1 bit.

## 12 | Paying for wrong beliefs

You believe rain has a chance of 10%, and it rains on 50% of days. Your average surprise is then larger than it had to be. That average is the **cross-entropy**: how surprised your beliefs are by what really happens.

$ H(real, belief) = −Σ real · log(belief)

```run What belief gives the smallest number? Try 0.3 and 0.5.
from math import log

def cross_entropy(real, belief):
    return -sum(r * log(b) for r, b in zip(real, belief) if r > 0)

real = [0.5, 0.5]
for b in (0.1, 0.4, 0.5):
    print(b, round(cross_entropy(real, [b, 1 - b]), 3))
```

It's smallest when belief and reality agree, and even then it isn't 0: what remains is the entropy of reality itself. The rest, what your wrong belief costs on top, is the **KL divergence**.

~ cross-entropy | Make the model sure and wrong | The price of a prediction

### This is the loss you train with

For one picture with the right class known, reality is 1 for that class. All that's left is −log of the chance the model gave to it. Sure and right costs nothing, unsure costs a little, **sure and wrong costs enormously**. That's why a model learns to be careful.

? A model gives the right class a chance of 0.01. What does cross-entropy do?

- It gives a large loss, about 4.6

* A loss of 0.99
* A loss of 0.01
* Nothing, only the class counts
  = −ln 0.01 ≈ 4.6. Being sure of something wrong is the most expensive mistake.
