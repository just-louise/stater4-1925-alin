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
    pub fn multiply(&self, rhs: &Matrix) -> Option<Matrix> {
        if self.cols != rhs.rows {
            return None;
        }
        let mut out = Matrix::new(self.rows, rhs.cols, vec![0.; self.rows * rhs.cols]);
        for i in 0..self.rows {
            for j in 0..rhs.cols {
                out.data[i * rhs.cols + j] =
                    (0..self.cols).map(|k| self.get(i, k) * rhs.get(k, j)).sum();
            }
        }
        Some(out)
    }
    pub fn transpose(&self) -> Matrix {
        let mut t = Matrix::new(self.cols, self.rows, vec![0.; self.data.len()]);
        for i in 0..self.rows {
            for j in 0..self.cols {
                t.set(j, i, self.get(i, j));
            }
        }
        t
    }
    pub fn det_obe(&self) -> Option<f64> {
        if self.rows != self.cols {
            return None;
        }
        let n = self.rows;
        let mut m = self.clone();
        let mut det = 1.;
        for c in 0..n {
            // pivot parsial: ambil baris dengan |nilai| terbesar di kolom c
            let p = (c..n)
                .max_by(|&a, &b| m.get(a, c).abs().total_cmp(&m.get(b, c).abs()))
                .unwrap();
            if m.get(p, c).abs() <= EPS {
                return Some(0.);
            }
            if p != c {
                for k in 0..n {
                    m.data.swap(p * n + k, c * n + k);
                }
                det = -det; // tiap pertukaran baris membalik tanda
            }
            det *= m.get(c, c);
            for r in c + 1..n {
                let f = m.get(r, c) / m.get(c, c);
                for k in c..n {
                    m.data[r * n + k] -= f * m.data[c * n + k];
                }
            }
        }
        Some(det)
    }
    pub fn inverse_gauss_jordan(&self) -> Option<Matrix> {
        if self.rows != self.cols {
            return None;
        }
        let n = self.rows;
        let w = 2 * n;
        // matriks augmented [A | I]
        let mut a = vec![0.; n * w];
        for i in 0..n {
            for j in 0..n {
                a[i * w + j] = self.get(i, j);
            }
            a[i * w + n + i] = 1.;
        }
        for c in 0..n {
            let p = (c..n)
                .max_by(|&x, &y| a[x * w + c].abs().total_cmp(&a[y * w + c].abs()))
                .unwrap();
            if a[p * w + c].abs() <= EPS {
                return None; // singular
            }
            for k in 0..w {
                a.swap(p * w + k, c * w + k);
            }
            let piv = a[c * w + c];
            for k in 0..w {
                a[c * w + k] /= piv;
            }
            for r in (0..n).filter(|&r| r != c) {
                let f = a[r * w + c];
                for k in 0..w {
                    a[r * w + k] -= f * a[c * w + k];
                }
            }
        }
        let data = (0..n).flat_map(|i| a[i * w + n..(i + 1) * w].to_vec()).collect();
        Some(Matrix::new(n, n, data))
    }
    pub fn rank_and_nullity(&self) -> (usize, usize) {
        todo!("Tentukan rank dan dimensi kernel.")
    }
}

pub fn solve_spl_non_homogen(_a: &Matrix, _b: &[f64]) -> NonHomogenSolution {
    todo!("Bedakan solusi unik, tak hingga, dan sistem tidak konsisten.")
}
pub fn solve_spl_homogen(_a: &Matrix) -> HomogenSolution {
    todo!("Jika ada variabel bebas, kembalikan satu vektor kernel bukan nol.")
}
pub fn cross_product_3d(_a: [f64; 3], _b: [f64; 3]) -> [f64; 3] {
    todo!("Hitung hasil kali silang dengan kaidah tangan kanan.")
}

#[cfg(test)]
mod tests;
