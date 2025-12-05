import React, { useState, useEffect } from 'react';

import './SupabaseGuide.css';

const DashboardGuide = () => {
  const [activeSection, setActiveSection] = useState('estadisticas');
  const [showCopied, setShowCopied] = useState('');
  const [codeExamples, setCodeExamples] = useState({});

  useEffect(() => {
    const examples = {
      // 📊 ESTADÍSTICAS GENERALES
      estadisticasGenerales: `// 📊 CONSULTA COMPLETA DE ESTADÍSTICAS
useEffect(() => {
  const cargarEstadisticas = async () => {
    try {
      // Ejecutar todas las consultas en paralelo
      const [
        productosRes,
        categoriasRes,
        marcasRes,
        pedidosRes,
        usuariosRes,
        dolarRes,
      ] = await Promise.all([
        // Productos activos
        supabase
          .from("productos")
          .select("id", { count: 'exact', head: true })
          .eq('idestatus', 1),
        
        // Categorías activas
        supabase
          .from("categorias")
          .select("id", { count: 'exact', head: true })
          .eq('idestatus', 1),
        
        // Marcas activas
        supabase
          .from("marcas")
          .select("id", { count: 'exact', head: true })
          .eq('idestatus', 1),
        
        // Pedidos del mes actual
        supabase
          .from("pedidos")
          .select("id", { count: 'exact', head: true })
          .gte('fecha_pedido', inicioMes)
          .lte('fecha_pedido', finMes),
        
        // Usuarios registrados
        supabase
          .from("usuarios")
          .select("id", { count: 'exact', head: true }),
        
        // Último valor del dólar
        supabase
          .from("dolar")
          .select("monto, fecha")
          .order("id", { ascending: false })
          .limit(1),
      ]);

      // Calcular fechas para el mes actual
      const ahora = new Date();
      const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1).toISOString();
      const finMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0).toISOString();

      setStats({
        totalProductos: productosRes.count || 0,
        totalCategorias: categoriasRes.count || 0,
        totalMarcas: marcasRes.count || 0,
        totalPedidos: pedidosRes.count || 0,
        totalUsuarios: usuariosRes.count || 0,
        dolarHoy: dolarRes.data?.[0]?.monto || 0,
        fechaDolar: dolarRes.data?.[0]?.fecha || null,
      });
      
    } catch (err) {
      console.error("Error al cargar estadísticas:", err);
    }
  };

  cargarEstadisticas();
}, []);`,

      // 📈 VENTAS Y PEDIDOS
      ventasHoy: `// 📈 VENTAS DE HOY
const cargarVentasHoy = async () => {
  const hoy = new Date();
  const inicioDia = new Date(hora.getFullYear(), hoy.getMonth(), hoy.getDate()).toISOString();
  const finDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1).toISOString();

  const { data, error } = await supabase
    .from('pedidos')
    .select('id, total, estado, fecha_pedido')
    .gte('fecha_pedido', inicioDia)
    .lte('fecha_pedido', finDia)
    .neq('estado', 'cancelado')
    .order('fecha_pedido', { ascending: false });

  if (error) {
    console.error('Error al cargar ventas:', error);
    return { ventas: [], totalHoy: 0 };
  }

  // Calcular total del día
  const totalHoy = data.reduce((sum, pedido) => sum + parseFloat(pedido.total), 0);
  
  return {
    ventas: data,
    totalHoy: totalHoy,
    cantidadPedidos: data.length
  };
};`,

      ventasPorMes: `// 📈 VENTAS POR MES (ÚLTIMOS 6 MESES)
const cargarVentasPorMes = async () => {
  const hoy = new Date();
  const seisMesesAtras = new Date(hoy.getFullYear(), hoy.getMonth() - 5, 1);
  
  const { data, error } = await supabase
    .from('pedidos')
    .select('total, fecha_pedido')
    .gte('fecha_pedido', seisMesesAtras.toISOString())
    .neq('estado', 'cancelado');

  if (error) {
    console.error('Error:', error);
    return [];
  }

  // Agrupar por mes
  const ventasPorMes = data.reduce((acc, pedido) => {
    const fecha = new Date(pedido.fecha_pedido);
    const mesAnio = \`\${fecha.getFullYear()}-\${fecha.getMonth() + 1}\`;
    
    if (!acc[mesAnio]) {
      acc[mesAnio] = 0;
    }
    acc[mesAnio] += parseFloat(pedido.total);
    
    return acc;
  }, {});

  // Convertir a array para gráficos
  return Object.entries(ventasPorMes).map(([mes, total]) => ({
    mes,
    total: Math.round(total * 100) / 100
  }));
};`,

      // 🔝 PRODUCTOS MÁS VENDIDOS
      productosMasVendidos: `// 🔝 TOP 10 PRODUCTOS MÁS VENDIDOS
const cargarProductosMasVendidos = async () => {
  const { data, error } = await supabase
    .from('items_pedido')
    .select(\`
      cantidad,
      productos (
        id,
        nombre,
        precio,
        imagen
      )
    \`)
    .limit(10);

  if (error) {
    console.error('Error:', error);
    return [];
  }

  // Agrupar por producto y sumar cantidades
  const productosMap = {};
  
  data.forEach(item => {
    const producto = item.productos;
    if (!productosMap[producto.id]) {
      productosMap[producto.id] = {
        id: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        imagen: producto.imagen,
        totalVendido: 0,
        cantidadVendida: 0
      };
    }
    productosMap[producto.id].cantidadVendida += item.cantidad;
    productosMap[producto.id].totalVendido += item.cantidad * producto.precio;
  });

  // Convertir a array y ordenar
  return Object.values(productosMap)
    .sort((a, b) => b.cantidadVendida - a.cantidadVendida)
    .slice(0, 10);
};`,

      productosBajoStock: `// ⚠️ PRODUCTOS CON STOCK BAJO
const cargarProductosBajoStock = async () => {
  const { data, error } = await supabase
    .from('productos')
    .select(\`
      id,
      nombre,
      precio,
      stock,
      imagen,
      marcas (nombre)
    \`)
    .eq('idestatus', 1)
    .lt('stock', 10)  // Stock menor a 10 unidades
    .order('stock', { ascending: true })
    .limit(20);

  if (error) {
    console.error('Error:', error);
    return [];
  }

  return data.map(producto => ({
    ...producto,
    alerta: producto.stock < 5 ? 'crítico' : 'bajo'
  }));
};`,

      // 👥 ESTADÍSTICAS DE USUARIOS
      usuariosNuevos: `// 👥 USUARIOS NUEVOS (ÚLTIMOS 30 DÍAS)
const cargarUsuariosNuevos = async () => {
  const treintaDiasAtras = new Date();
  treintaDiasAtras.setDate(treintaDiasAtras.getDate() - 30);

  const { data, error } = await supabase
    .from('usuarios')
    .select('id, nombre, email, created_at')
    .gte('created_at', treintaDiasAtras.toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error:', error);
    return [];
  }

  // Agrupar por día para gráfico
  const usuariosPorDia = data.reduce((acc, usuario) => {
    const fecha = new Date(usuario.created_at).toLocaleDateString();
    acc[fecha] = (acc[fecha] || 0) + 1;
    return acc;
  }, {});

  return {
    listaUsuarios: data,
    porDia: Object.entries(usuariosPorDia).map(([fecha, cantidad]) => ({
      fecha,
      cantidad
    }))
  };
};`,

      usuariosActivos: `// 👥 USUARIOS MÁS ACTIVOS (CON MÁS PEDIDOS)
const cargarUsuariosActivos = async () => {
  const { data, error } = await supabase
    .from('pedidos')
    .select(\`
      usuario_id,
      usuarios (nombre, email),
      total
    \`)
    .neq('estado', 'cancelado')
    .order('fecha_pedido', { ascending: false });

  if (error) {
    console.error('Error:', error);
    return [];
  }

  // Agrupar por usuario
  const usuariosMap = {};
  
  data.forEach(pedido => {
    const usuario = pedido.usuarios;
    if (!usuario) return;
    
    if (!usuariosMap[pedido.usuario_id]) {
      usuariosMap[pedido.usuario_id] = {
        id: pedido.usuario_id,
        nombre: usuario.nombre,
        email: usuario.email,
        totalGastado: 0,
        cantidadPedidos: 0
      };
    }
    
    usuariosMap[pedido.usuario_id].cantidadPedidos += 1;
    usuariosMap[pedido.usuario_id].totalGastado += parseFloat(pedido.total);
  });

  // Ordenar por cantidad de pedidos
  return Object.values(usuariosMap)
    .sort((a, b) => b.cantidadPedidos - a.cantidadPedidos)
    .slice(0, 10);
};`,

      // 💰 ESTADÍSTICAS FINANCIERAS
      ingresosTotales: `// 💰 INGRESOS TOTALES Y PROMEDIO
const cargarEstadisticasFinancieras = async () => {
  // 1. Ingresos totales
  const { data: pedidos, error } = await supabase
    .from('pedidos')
    .select('total, fecha_pedido')
    .neq('estado', 'cancelado');

  if (error) {
    console.error('Error:', error);
    return null;
  }

  // Calcular estadísticas
  const ingresosTotales = pedidos.reduce((sum, p) => sum + parseFloat(p.total), 0);
  const promedioPedido = ingresosTotales / pedidos.length;
  
  // 2. Pedidos del mes
  const ahora = new Date();
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const pedidosEsteMes = pedidos.filter(p => 
    new Date(p.fecha_pedido) >= inicioMes
  );
  const ingresosMes = pedidosEsteMes.reduce((sum, p) => sum + parseFloat(p.total), 0);

  return {
    ingresosTotales: Math.round(ingresosTotales * 100) / 100,
    ingresosMes: Math.round(ingresosMes * 100) / 100,
    promedioPedido: Math.round(promedioPedido * 100) / 100,
    totalPedidos: pedidos.length,
    pedidosEsteMes: pedidosEsteMes.length
  };
};`,

      pedidosPorEstado: `// 📊 PEDIDOS POR ESTADO
const cargarPedidosPorEstado = async () => {
  const { data, error } = await supabase
    .from('pedidos')
    .select('estado')
    .not('estado', 'is', null);

  if (error) {
    console.error('Error:', error);
    return [];
  }

  // Contar por estado
  const conteoPorEstado = data.reduce((acc, pedido) => {
    acc[pedido.estado] = (acc[pedido.estado] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(conteoPorEstado).map(([estado, cantidad]) => ({
    estado,
    cantidad,
    porcentaje: Math.round((cantidad / data.length) * 100)
  }));
};`,

      // 📦 COMPONENTE DASHBOARD COMPLETO
      dashboardCompleto: `// 📊 COMPONENTE DASHBOARD COMPLETO
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const DashboardCompleto = () => {
  const [estadisticas, setEstadisticas] = useState({
    totales: {},
    ventasHoy: { ventas: [], total: 0, cantidad: 0 },
    productosTop: [],
    productosBajoStock: [],
    usuariosNuevos: [],
    ingresos: {},
    pedidosPorEstado: []
  });
  const [cargando, setCargando] = useState(true);
  const [periodo, setPeriodo] = useState('hoy'); // hoy, semana, mes, año

  useEffect(() => {
    cargarDashboard();
  }, [periodo]);

  const cargarDashboard = async () => {
    setCargando(true);
    try {
      // Ejecutar todas las consultas en paralelo
      const [
        estadisticasRes,
        ventasHoyRes,
        productosTopRes,
        productosStockRes,
        usuariosRes,
        ingresosRes,
        estadosRes
      ] = await Promise.all([
        cargarEstadisticasGenerales(),
        cargarVentasHoy(),
        cargarProductosMasVendidos(),
        cargarProductosBajoStock(),
        cargarUsuariosNuevos(),
        cargarEstadisticasFinancieras(),
        cargarPedidosPorEstado()
      ]);

      setEstadisticas({
        totales: estadisticasRes,
        ventasHoy: ventasHoyRes,
        productosTop: productosTopRes,
        productosBajoStock: productosStockRes,
        usuariosNuevos: usuariosRes,
        ingresos: ingresosRes,
        pedidosPorEstado: estadosRes
      });

    } catch (error) {
      console.error('Error al cargar dashboard:', error);
    } finally {
      setCargando(false);
    }
  };

  // Función para calcular crecimiento porcentual
  const calcularCrecimiento = (actual, anterior) => {
    if (anterior === 0) return 100;
    return Math.round(((actual - anterior) / anterior) * 100);
  };

  if (cargando) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
        <p className="mt-2">Cargando datos del dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      <h2 className="mb-4">Dashboard de Administración</h2>
      
      {/* Cards de Estadísticas */}
      <div className="row mb-4">
        <div className="col-md-3 mb-3">
          <div className="card border-primary">
            <div className="card-body">
              <h5 className="card-title">Ingresos Hoy</h5>
              <h3 className="text-primary">
                {estadisticas.ventasHoy.total.toLocaleString()}
              </h3>
              <small>{estadisticas.ventasHoy.cantidad} pedidos</small>
            </div>
          </div>
        </div>
        
        <div className="col-md-3 mb-3">
          <div className="card border-success">
            <div className="card-body">
              <h5 className="card-title">Productos Activos</h5>
              <h3 className="text-success">
                {estadisticas.totales.totalProductos}
              </h3>
              <small>{estadisticas.productosBajoStock.length} con stock bajo</small>
            </div>
          </div>
        </div>
        
        <div className="col-md-3 mb-3">
          <div className="card border-warning">
            <div className="card-body">
              <h5 className="card-title">Usuarios Registrados</h5>
              <h3 className="text-warning">
                {estadisticas.totales.totalUsuarios}
              </h3>
              <small>{estadisticas.usuariosNuevos.length} nuevos este mes</small>
            </div>
          </div>
        </div>
        
        <div className="col-md-3 mb-3">
          <div className="card border-info">
            <div className="card-body">
              <h5 className="card-title">Pedidos Totales</h5>
              <h3 className="text-info">
                {estadisticas.totales.totalPedidos}
              </h3>
              <small>Ingresos totales: {estadisticas.ingresos.ingresosTotales?.toLocaleString()}</small>
            </div>
          </div>
        </div>
      </div>

      {/* Sección Productos */}
      <div className="row mb-4">
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Productos Más Vendidos</h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Vendidos</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {estadisticas.productosTop.slice(0, 5).map(producto => (
                      <tr key={producto.id}>
                        <td>{producto.nombre}</td>
                        <td>{producto.cantidadVendida}</td>
                        <td>{producto.totalVendido.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-md-6">
          <div className="card">
            <div className="card-header bg-warning">
              <h5 className="mb-0">Productos con Stock Bajo</h5>
            </div>
            <div className="card-body">
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>Stock</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {estadisticas.productosBajoStock.slice(0, 5).map(producto => (
                      <tr key={producto.id}>
                        <td>{producto.nombre}</td>
                        <td>
                          <span className={\`badge \${producto.stock < 5 ? 'bg-danger' : 'bg-warning'}\`}>
                            {producto.stock}
                          </span>
                        </td>
                        <td>
                          {producto.stock < 5 ? 'Crítico' : 'Bajo'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sección Pedidos */}
      <div className="row">
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Últimos Pedidos</h5>
            </div>
            <div className="card-body">
              {estadisticas.ventasHoy.ventas.slice(0, 5).map(pedido => (
                <div key={pedido.id} className="border-bottom py-2">
                  <div className="d-flex justify-content-between">
                    <span>Pedido #{pedido.id}</span>
                    <span className={\`badge bg-\${pedido.estado === 'entregado' ? 'success' : 'warning'}\`}>
                      {pedido.estado}
                    </span>
                  </div>
                  <small className="text-muted">
                    {new Date(pedido.fecha_pedido).toLocaleString()} - 
                    {parseFloat(pedido.total).toLocaleString()}
                  </small>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="col-md-6">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Pedidos por Estado</h5>
            </div>
            <div className="card-body">
              {estadisticas.pedidosPorEstado.map(item => (
                <div key={item.estado} className="mb-2">
                  <div className="d-flex justify-content-between">
                    <span>{item.estado}</span>
                    <span>{item.cantidad} ({item.porcentaje}%)</span>
                  </div>
                  <div className="progress" style={{ height: '8px' }}>
                    <div 
                      className="progress-bar" 
                      role="progressbar" 
                      style={{ width: \`\${item.porcentaje}%\` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardCompleto;`
    };
    
    setCodeExamples(examples);
  }, []);

  const copyToClipboard = (code, key) => {
    navigator.clipboard.writeText(code);
    setShowCopied(key);
    setTimeout(() => setShowCopied(''), 2000);
  };

  const sections = [
    { id: 'estadisticas', title: '📊 Estadísticas Generales', icon: 'bi-bar-chart' },
    { id: 'ventas', title: '📈 Ventas y Pedidos', icon: 'bi-cart' },
    { id: 'productos', title: '🔝 Productos Destacados', icon: 'bi-box' },
    { id: 'usuarios', title: '👥 Estadísticas de Usuarios', icon: 'bi-people' },
    { id: 'finanzas', title: '💰 Estadísticas Financieras', icon: 'bi-cash' },
    { id: 'completo', title: '📦 Dashboard Completo', icon: 'bi-speedometer' }
  ];

  return (
    <div className="container-fluid py-4">
      <header className="mb-5 text-center">
        <h1 className="display-5 fw-bold text-primary">
          <i className="bi bi-speedometer me-3"></i>
          Guía de Dashboard con Supabase
        </h1>
        <p className="lead text-muted">
          Consultas avanzadas para construir dashboards administrativos
        </p>
      </header>

      <div className="row">
        {/* Navegación */}
        <div className="col-lg-3 mb-4">
          <div className="card shadow-sm sticky-top" style={{ top: '20px' }}>
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0">
                <i className="bi bi-graph-up me-2"></i>
                Secciones del Dashboard
              </h5>
            </div>
            <div className="list-group list-group-flush">
              {sections.map(section => (
                <button
                  key={section.id}
                  className={`list-group-item list-group-item-action d-flex align-items-center ${activeSection === section.id ? 'active' : ''}`}
                  onClick={() => setActiveSection(section.id)}
                >
                  <i className={`${section.icon} me-2`}></i>
                  {section.title}
                </button>
              ))}
            </div>
          </div>

          {/* Performance Tips */}
          <div className="card shadow-sm mt-4">
            <div className="card-body">
              <h6 className="card-title">
                <i className="bi bi-lightning me-2"></i>
                Optimización
              </h6>
              <ul className="small">
                <li>Usa <code>Promise.all()</code> para consultas paralelas</li>
                <li>Implementa caché para datos que no cambian seguido</li>
                <li>Usa <code>{`{ count: 'exact', head: true }`}</code> para conteos rápidos</li>
                <li>Limita resultados con <code>.limit()</code></li>
                <li>Considera webhooks para actualizaciones en tiempo real</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="col-lg-9">
          <div className="card shadow">
            <div className="card-body p-4">
              
              {/* SECCIÓN: ESTADÍSTICAS GENERALES */}
              {activeSection === 'estadisticas' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-bar-chart me-2"></i>
                    📊 Estadísticas Generales del Sistema
                  </h2>
                  
                  <div className="alert alert-info">
                    <h5 className="alert-heading">
                      <i className="bi bi-cpu me-2"></i>
                      Optimización con Promise.all()
                    </h5>
                    <p className="mb-0">
                      En lugar de hacer consultas secuenciales, usa <code>Promise.all()</code> 
                      para ejecutar múltiples consultas en paralelo y reducir el tiempo de carga.
                    </p>
                  </div>

                  <div className="card mb-4">
                    <div className="card-header bg-light d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">Código para Estadísticas Generales</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.estadisticasGenerales, 'estadisticasGenerales')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'estadisticasGenerales' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded">
                        <code>{codeExamples.estadisticasGenerales}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-success text-white">
                          <h6 className="mb-0">Métricas Incluidas</h6>
                        </div>
                        <div className="card-body">
                          <ul>
                            <li>✅ Total de productos activos</li>
                            <li>✅ Total de categorías activas</li>
                            <li>✅ Total de marcas activas</li>
                            <li>✅ Pedidos del mes actual</li>
                            <li>✅ Total de usuarios registrados</li>
                            <li>✅ Último valor del dólar</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-warning text-dark">
                          <h6 className="mb-0">Optimizaciones Aplicadas</h6>
                        </div>
                        <div className="card-body">
                          <ul>
                            <li><code>{`{ count: 'exact', head: true }`}</code> - Solo cuenta, no trae datos</li>
                            <li><code>Promise.all()</code> - Consultas paralelas</li>
                            <li>Filtros por fecha para limitar resultados</li>
                            <li><code>.limit(1)</code> para el dólar</li>
                            <li>Manejo de errores individual por consulta</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECCIÓN: VENTAS Y PEDIDOS */}
              {activeSection === 'ventas' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-cart me-2"></i>
                    📈 Análisis de Ventas y Pedidos
                  </h2>
                  
                  <div className="mb-4">
                    <h5>1. Ventas del Día Actual</h5>
                    <div className="card">
                      <div className="card-header bg-light d-flex justify-content-between align-items-center">
                        <small className="text-muted">Total de ventas y pedidos del día de hoy</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.ventasHoy, 'ventasHoy')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'ventasHoy' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.ventasHoy}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>2. Ventas por Mes (Gráfico de Líneas)</h5>
                    <div className="card">
                      <div className="card-header bg-light d-flex justify-content-between align-items-center">
                        <small className="text-muted">Datos para gráfico de ventas mensuales</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.ventasPorMes, 'ventasPorMes')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'ventasPorMes' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.ventasPorMes}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-success">
                    <h5 className="alert-heading">
                      <i className="bi bi-graph-up-arrow me-2"></i>
                      KPIs Recomendados para Ventas
                    </h5>
                    <div className="row">
                      <div className="col-md-6">
                        <ul className="mb-0">
                          <li><strong>Ticket Promedio:</strong> Total ventas / N° pedidos</li>
                          <li><strong>Tasa de Conversión:</strong> Pedidos / Visitantes</li>
                          <li><strong>Ventas Recurrentes:</strong> Clientes que vuelven a comprar</li>
                        </ul>
                      </div>
                      <div className="col-md-6">
                        <ul className="mb-0">
                          <li><strong>Estacionalidad:</strong> Ventas por día de semana/mes</li>
                          <li><strong>Margen de Ganancia:</strong> (Venta - Costo) / Venta</li>
                          <li><strong>Tasa de Abandono:</strong> Carritos no finalizados</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECCIÓN: PRODUCTOS DESTACADOS */}
              {activeSection === 'productos' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-box me-2"></i>
                    🔝 Análisis de Productos
                  </h2>
                  
                  <div className="row">
                    <div className="col-md-6 mb-4">
                      <div className="card h-100">
                        <div className="card-header bg-light d-flex justify-content-between align-items-center">
                          <h6 className="mb-0">Productos Más Vendidos</h6>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => copyToClipboard(codeExamples.productosMasVendidos, 'productosMasVendidos')}
                          >
                            <i className="bi bi-copy me-1"></i>
                            Copiar
                          </button>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.productosMasVendidos}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                    
                    <div className="col-md-6 mb-4">
                      <div className="card h-100">
                        <div className="card-header bg-light d-flex justify-content-between align-items-center">
                          <h6 className="mb-0">Productos con Stock Bajo</h6>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => copyToClipboard(codeExamples.productosBajoStock, 'productosBajoStock')}
                          >
                            <i className="bi bi-copy me-1"></i>
                            Copiar
                          </button>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.productosBajoStock}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-warning">
                    <h5 className="alert-heading">
                      <i className="bi bi-exclamation-triangle me-2"></i>
                      Alertas Automáticas Recomendadas
                    </h5>
                    <ul className="mb-0">
                      <li><strong>Stock Crítico:</strong> Productos con menos de 5 unidades</li>
                      <li><strong>Productos Inactivos:</strong> Sin ventas en 30 días</li>
                      <li><strong>Precios Desactualizados:</strong> Precio diferente al de la competencia</li>
                      <li><strong>Rotura de Stock:</strong> Productos agotados</li>
                      <li><strong>Devoluciones Altas:</strong> Productos con muchas devoluciones</li>
                    </ul>
                  </div>
                </div>
              )}

              {/* SECCIÓN: USUARIOS */}
              {activeSection === 'usuarios' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-people me-2"></i>
                    👥 Análisis de Usuarios
                  </h2>
                  
                  <div className="row">
                    <div className="col-md-6 mb-4">
                      <div className="card h-100">
                        <div className="card-header bg-light d-flex justify-content-between align-items-center">
                          <h6 className="mb-0">Usuarios Nuevos (Últimos 30 días)</h6>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => copyToClipboard(codeExamples.usuariosNuevos, 'usuariosNuevos')}
                          >
                            <i className="bi bi-copy me-1"></i>
                            Copiar
                          </button>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.usuariosNuevos}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                    
                    <div className="col-md-6 mb-4">
                      <div className="card h-100">
                        <div className="card-header bg-light d-flex justify-content-between align-items-center">
                          <h6 className="mb-0">Usuarios Más Activos</h6>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => copyToClipboard(codeExamples.usuariosActivos, 'usuariosActivos')}
                          >
                            <i className="bi bi-copy me-1"></i>
                            Copiar
                          </button>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.usuariosActivos}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-info">
                    <h5 className="alert-heading">
                      <i className="bi bi-person-badge me-2"></i>
                      Segmentación de Usuarios Recomendada
                    </h5>
                    <div className="row">
                      <div className="col-md-6">
                        <ul className="mb-0">
                          <li><strong>Nuevos:</strong> Registrados en últimos 7 días</li>
                          <li><strong>Activos:</strong> Compraron en últimos 30 días</li>
                          <li><strong>Inactivos:</strong> Sin compras en 90 días</li>
                          <li><strong>VIP:</strong> Más de 5 compras o $1000+ gastados</li>
                        </ul>
                      </div>
                      <div className="col-md-6">
                        <ul className="mb-0">
                          <li><strong>Carrito Abandonado:</strong> Productos en carrito sin comprar</li>
                          <li><strong>Suscriptores:</strong> Suscritos al newsletter</li>
                          <li><strong>Recomendadores:</strong> Compartieron en redes</li>
                          <li><strong>Problemáticos:</strong> Muchas devoluciones/reclamos</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECCIÓN: FINANZAS */}
              {activeSection === 'finanzas' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-cash me-2"></i>
                    💰 Análisis Financiero
                  </h2>
                  
                  <div className="row">
                    <div className="col-md-6 mb-4">
                      <div className="card h-100">
                        <div className="card-header bg-light d-flex justify-content-between align-items-center">
                          <h6 className="mb-0">Ingresos Totales y Promedio</h6>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => copyToClipboard(codeExamples.ingresosTotales, 'ingresosTotales')}
                          >
                            <i className="bi bi-copy me-1"></i>
                            Copiar
                          </button>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.ingresosTotales}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                    
                    <div className="col-md-6 mb-4">
                      <div className="card h-100">
                        <div className="card-header bg-light d-flex justify-content-between align-items-center">
                          <h6 className="mb-0">Pedidos por Estado</h6>
                          <button 
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => copyToClipboard(codeExamples.pedidosPorEstado, 'pedidosPorEstado')}
                          >
                            <i className="bi bi-copy me-1"></i>
                            Copiar
                          </button>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.pedidosPorEstado}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-success">
                    <h5 className="alert-heading">
                      <i className="bi bi-calculator me-2"></i>
                      Métricas Financieras Clave
                    </h5>
                    <div className="row">
                      <div className="col-md-6">
                        <ul className="mb-0">
                          <li><strong>LTV (Lifetime Value):</strong> Valor promedio de un cliente</li>
                          <li><strong>CAC (Customer Acquisition Cost):</strong> Costo de adquirir cliente</li>
                          <li><strong>ROI (Return on Investment):</strong> Retorno sobre inversión</li>
                          <li><strong>Margen Bruto:</strong> (Ventas - Costos) / Ventas</li>
                        </ul>
                      </div>
                      <div className="col-md-6">
                        <ul className="mb-0">
                          <li><strong>Churn Rate:</strong> Tasa de cancelación/abandono</li>
                          <li><strong>ARPU (Average Revenue Per User):</strong> Ingresos por usuario</li>
                          <li><strong>Conversion Rate:</strong> Visitantes que compran</li>
                          <li><strong>Inventory Turnover:</strong> Rotación de inventario</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECCIÓN: DASHBOARD COMPLETO */}
              {activeSection === 'completo' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-speedometer me-2"></i>
                    📦 Componente Dashboard Completo
                  </h2>
                  
                  <div className="alert alert-success">
                    <h5 className="alert-heading">
                      <i className="bi bi-rocket me-2"></i>
                      Dashboard Listo para Implementar
                    </h5>
                    <p className="mb-0">
                      Este componente incluye todas las consultas anteriores organizadas en un
                      dashboard profesional con cards, tablas y visualizaciones.
                    </p>
                  </div>

                  <div className="card mb-4">
                    <div className="card-header bg-light d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">DashboardCompleto.jsx</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.dashboardCompleto, 'dashboardCompleto')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'dashboardCompleto' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                        <code>{codeExamples.dashboardCompleto}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <div className="card">
                        <div className="card-header bg-primary text-white">
                          <h6 className="mb-0">Características Incluidas</h6>
                        </div>
                        <div className="card-body">
                          <ul>
                            <li>✅ Cards de estadísticas principales</li>
                            <li>✅ Tabla de productos más vendidos</li>
                            <li>✅ Alerta de stock bajo</li>
                            <li>✅ Lista de últimos pedidos</li>
                            <li>✅ Gráfico de pedidos por estado</li>
                            <li>✅ Carga optimizada con Promise.all()</li>
                            <li>✅ Manejo de estados de carga</li>
                            <li>✅ Diseño responsive con Bootstrap</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="card">
                        <div className="card-header bg-info text-white">
                          <h6 className="mb-0">Mejoras Posibles</h6>
                        </div>
                        <div className="card-body">
                          <ul>
                            <li>🔧 Gráficos con Chart.js o Recharts</li>
                            <li>🔧 Filtros por fecha personalizados</li>
                            <li>🔧 Exportar datos a Excel/PDF</li>
                            <li>🔧 Suscripciones en tiempo real</li>
                            <li>🔧 Notificaciones push</li>
                            <li>🔧 Dark mode</li>
                            <li>🔧 Dashboard por roles (admin/user)</li>
                            <li>🔧 Caché con localStorage</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardGuide;