pub const EPS: f64 = 1e-6;

#[derive(Clone, Debug, PartialEq)]
pub struct Matrix {
    pub rows: usize,
    pub cols: usize,
    pub data: Vec<f64>,
}
#[derive(Clone, Debug, PartialEq)]
pub enum NonHomogenSolution {
    Unique(Vec<f64>),
    Infinite,
    Inconsistent,
}
#[derive(Clone, Debug, PartialEq)]
pub enum HomogenSolution {
    TrivialOnly,
    NonTrivial(Vec<f64>),
}

impl Matrix {
    pub fn new(rows: usize, cols: usize, data: Vec<f64>) -> Self {
        assert_eq!(rows.checked_mul(cols), Some(data.len()));
        Self { rows, cols, data }
    }
    pub fn get(&self, row: usize, col: usize) -> f64 {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col]
    }
    pub fn set(&mut self, row: usize, col: usize, value: f64) {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col] = value;
    }
    pub fn multiply(&self, _rhs: &Matrix) -> Option<Matrix> {
        todo!("Periksa dimensi dan hitung hasil perkalian matriks.")
    }
    pub fn transpose(&self) -> Matrix {
        todo!("Tukarkan baris dengan kolom.")
    }
    pub fn det_obe(&self) -> Option<f64> {
        todo!("Gunakan OBE dan perhitungkan pertukaran baris.")
    }
    pub fn inverse_gauss_jordan(&self) -> Option<Matrix> {
        todo!("Gunakan eliminasi Gauss-Jordan. Periksa singularitas.")
    }
    pub fn rank_and_nullity(&self) -> (usize, usize) {
        let (_, pivots) = rref_augmented(self, None);
        let rank = pivots.len();
        (rank, self.cols - rank)
    }
}

fn rref_augmented(a: &Matrix, rhs: Option<&[f64]>) -> (Vec<Vec<f64>>, Vec<usize>) {
    let extra = usize::from(rhs.is_some());
    let mut aug: Vec<Vec<f64>> = (0..a.rows)
        .map(|r| {
            let mut row = Vec::with_capacity(a.cols + extra);
            for c in 0..a.cols {
                row.push(a.get(r, c));
            }
            if let Some(b) = rhs {
                row.push(b[r]);
            }
            row
        })
        .collect();

    let mut pivots = Vec::new();
    let mut row = 0;
    for col in 0..a.cols {
        if row >= a.rows {
            break;
        }
        let (pivot_row, max_val) = (row..a.rows)
            .map(|r| (r, aug[r][col].abs()))
            .max_by(|x, y| x.1.total_cmp(&y.1))
            .unwrap();
        if max_val <= EPS {
            continue;
        }
        aug.swap(row, pivot_row);
        let scale = aug[row][col];
        for c in col..a.cols + extra {
            aug[row][c] /= scale;
        }
        for r in 0..a.rows {
            if r != row && aug[r][col].abs() > EPS {
                let factor = aug[r][col];
                for c in col..a.cols + extra {
                    aug[r][c] -= factor * aug[row][c];
                }
            }
        }
        pivots.push(col);
        row += 1;
    }
    (aug, pivots)
}

pub fn solve_spl_non_homogen(a: &Matrix, b: &[f64]) -> NonHomogenSolution {
    assert_eq!(a.rows, b.len());
    let (aug, pivots) = rref_augmented(a, Some(b));
    let rank = pivots.len();
    for r in rank..a.rows {
        if aug[r][a.cols].abs() > EPS {
            return NonHomogenSolution::Inconsistent;
        }
    }
    if rank < a.cols {
        return NonHomogenSolution::Infinite;
    }
    let mut x = vec![0.0; a.cols];
    for (i, &pcol) in pivots.iter().enumerate() {
        x[pcol] = aug[i][a.cols];
    }
    NonHomogenSolution::Unique(x)
}

pub fn solve_spl_homogen(a: &Matrix) -> HomogenSolution {
    let (aug, pivots) = rref_augmented(a, None);
    let Some(free_col) = (0..a.cols).find(|c| !pivots.contains(c)) else {
        return HomogenSolution::TrivialOnly;
    };
    let mut v = vec![0.0; a.cols];
    v[free_col] = 1.0;
    for (r, &pcol) in pivots.iter().enumerate() {
        v[pcol] = -aug[r][free_col];
    }
    HomogenSolution::NonTrivial(v)
}

pub fn cross_product_3d(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

#[cfg(test)]
mod tests;
