# ⛽ SimulaCrisis Bolivia · Herramienta educativa de crisis económica

![HTML5](https://img.shields.io/badge/HTML5-%23E07A3A?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-%23E07A3A?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-%23E07A3A?style=for-the-badge&logo=javascript&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-%23E07A3A?style=for-the-badge&logo=chartdotjs&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-%23E07A3A?style=for-the-badge&logo=github&logoColor=white)

> **Simulador web interactivo** que modela el impacto real de la escasez de carburantes, el alza de precios, los bloqueos de rutas, el presupuesto familiar y las compras por pánico en Bolivia.  
> Desarrollado como **Desafío Final** para la materia *Programación Web I* (UMSA).

🔗 **[Ver página publicada](https://MaauPaau.github.io/proyecto-web-crisis/)**  
📁 **[Repositorio en GitHub](https://github.com/MaauPaau/proyecto-web-crisis.git)**

---

## 📌 Contexto real – Bolivia, junio 2026

- **Fin del subsidio a los carburantes** → diésel de Bs 2,85 a Bs 9,80/L.
- **29 días de bloqueos** en 2026 provocaron escasez masiva de alimentos, combustible y medicamentos.
- **41 puntos de bloqueo activos** en 7 departamentos (16 solo en La Paz).
- **Salario mínimo** Bs 3.300 – canasta básica familiar entre Bs 2.800 y Bs 3.800.
- **Rumores de desabastecimiento** que generan compras por pánico y vacían stocks en horas.

Este proyecto **no toma posición política**, sino que ofrece una **herramienta educativa** basada en datos públicos y fenómenos observables.

---

## 🧮 ¿Qué simula? (5 escenarios + simulador rápido)

| Escenario | Problema representado | Modelo matemático | Resultado típico |
|-----------|----------------------|-------------------|------------------|
| **A · Carburantes** | ¿Cuántos días dura la reserva de diésel/gasolina? | `Rₙ = Rₙ₋₁ + reabastecimiento – consumo` | Días hasta nivel crítico y hasta agotarse |
| **B · Precios de alimentos** | Incremento del gasto familiar por alza de precios | `% aumento = (P_act – P_ant)/P_ant × 100` | Gasto anterior vs actual, diferencia mensual |
| **C · Transporte** | Costo extra por desvíos o bloqueos | `Extra = (dist_desvío – dist_normal) × costo/km × viajes` | Gasto adicional semanal y mensual |
| **D · Presupuesto familiar** | ¿Alcanza el ingreso para la canasta básica? | `Saldo = presupuesto – Σ(precio × cantidad)` | Saldo restante o monto faltante |
| **E · Pánico colectivo** | Cómo un rumor dispara la demanda y agota el stock | `D_pánico = D_normal × (1 + %/100)` | Días de abastecimiento con/without pánico |

> Además incluye un **simulador rápido** en la página de inicio (tres cálculos express sin navegar entre pestañas).

---

## 🖥️ Tecnologías utilizadas

- **HTML5 semántico** – estructura con `header`, `nav`, `main`, `section`, `footer`.
- **CSS3** – diseño responsivo (media queries), paleta terracota/oscura, variables CSS, animaciones.
- **JavaScript** (Vanilla) – manipulación del DOM, eventos, validaciones, cálculos.
- **Chart.js** – gráficos de líneas, barras y doughnut para visualizar tendencias.
- **Font Awesome 6** – iconografía temática.
- **Git + GitHub Pages** – control de versiones y despliegue.

---

## 🚀 Instalación y uso local

1. **Clona el repositorio**  
   ```bash
   git clone https://github.com/MaauPaau/proyecto-web-crisis.git