import { Component, Suspense } from 'react';

class BarreraModulo extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  render() {
    if (this.state.fallo) return (
      <section className="error-msg" role="alert">
        No se pudo mostrar esta sección. Puedes intentar abrirla nuevamente.
        <button className="btn-small" type="button" onClick={() => this.setState({ fallo: false })}>Reintentar sección</button>
        <button className="btn-small" type="button" onClick={() => window.location.reload()}>Recargar aplicación</button>
      </section>
    );
    return this.props.children;
  }
}

// Aísla fallos de renderizado y de carga diferida.
export default function ModuloSeguro({ fallback, children }) {
  return <BarreraModulo><Suspense fallback={fallback}>{children}</Suspense></BarreraModulo>;
}
