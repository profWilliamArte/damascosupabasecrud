// src/views/dashboard/DashboardDam.jsx
import React, { useState, useEffect, useCallback } from 'react';
//componentes ya listos de coreui
import {
  CRow,
  CCol,
  CCard,
  CCardHeader,
  CCardBody,
  CWidgetStatsF,
  CWidgetStatsB,
  CTable,
  CTableHead,
  CTableRow,
  CTableHeaderCell,
  CTableBody,
  CTableDataCell,
  CBadge,
  CAlert,
  CProgress,
  CSpinner,
  CTooltip,
  CButton
} from '@coreui/react';
// iconos
import CIcon from '@coreui/icons-react';
import {
  cilBasket,
  cilTags,
  cilPeople,
  cilCart,
  cilUser,
  cilMoney,
  cilChart,
  cilDollar,
  cilWarning,
  cilStorage,
  cilFire,
  cilStar,
  cilXCircle,
  cilSpeedometer,
  cilGraph,
  cilListRich,
  cilCalculator
} from '@coreui/icons';
import { supabase } from '../../supabaseClient';

const SUPABASE_URL = "https://ctkmstznoyaxsszowzch.supabase.co";

const DashboardDam = () => {
  // ============================================
  // 1. ESTADOS DEL COMPONENTE
  // ============================================
  
  // Estadísticas generales del sistema
  const [stats, setStats] = useState({
    totalProductos: 0,
    totalCategorias: 0,
    totalMarcas: 0,
    totalPedidos: 0,
    totalUsuarios: 0,
    dolarHoy: 0,
    fechaDolar: null,
  });

  // Ventas del día actual
  const [ventasHoy, setVentasHoy] = useState({
    totalHoy: 0,
    cantidadPedidos: 0,
    cargando: true,
    error: null
  });

  // Estadísticas avanzadas de productos
  const [estadisticasProductos, setEstadisticasProductos] = useState({
    totalActivos: 0,
    totalInactivos: 0,
    stockTotal: 0,
    precioPromedio: 0,
    productosAgotados: 0,
    stockCritico: 0,
    stockBajo: 0,
    valorInventario: 0,
    cargando: true
  });

  // Datos para tablas
  const [productosDestacados, setProductosDestacados] = useState([]);
  const [productosStockBajo, setProductosStockBajo] = useState([]);
  const [productosEnCarritos, setProductosEnCarritos] = useState([]);
  const [productosMasVendidos, setProductosMasVendidos] = useState([]);

  // Estados de carga
  const [cargandoGeneral, setCargandoGeneral] = useState(true);
  const [cargandoVentas, setCargandoVentas] = useState(true);
  const [cargandoProductos, setCargandoProductos] = useState(true);

  // ============================================
  // 2. FUNCIONES DE CARGA DE DATOS
  // ============================================

  /**
   * 🔄 Función principal que carga todos los datos del dashboard
   * Esta función se ejecuta una vez al montar el componente
   */
  useEffect(() => {
    const cargarTodoElDashboard = async () => {
      setCargandoGeneral(true);
      
      try {
        // Ejecutar todas las cargas en paralelo para mejor performance
        await Promise.all([
          cargarEstadisticasGenerales(),
          cargarVentasDelDia(),
          cargarEstadisticasProductos(),
          cargarProductosMasVendidosReales(), 
          cargarProductosEnCarritosReales()   
        ]);
        
        setCargandoGeneral(false);
      } catch (error) {
        console.error('Error crítico al cargar dashboard:', error);
        setCargandoGeneral(false);
      }
    };

    cargarTodoElDashboard();
  }, []);

  /**
   * 📊 Carga las estadísticas generales del sistema
   * Uso de Promise.all() para cargar múltiples consultas en paralelo
   */
  const cargarEstadisticasGenerales = async () => {
    try {
      const [
        productosRes,
        categoriasRes,
        marcasRes,
        pedidosRes,
        usuariosRes,
        dolarRes,
      ] = await Promise.all([
        supabase.from("productos").select("id", { count: 'exact' }),
        supabase.from("categorias").select("id", { count: 'exact' }),
        supabase.from("marcas").select("id", { count: 'exact' }),
        supabase.from("pedidos").select("id", { count: 'exact' }),
        supabase.from("usuarios").select("id", { count: 'exact' }),
        supabase.from("dolar").select("monto, fecha").order("id", { ascending: false }).limit(1),
      ]);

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
      console.error("Error al cargar estadísticas generales:", err);
    }
  };

  /**
   * 💰 Carga las ventas del día actual
   * Filtra por fecha y excluye pedidos cancelados
   */
  const cargarVentasDelDia = async () => {
    setCargandoVentas(true);
    
    try {
      const hoy = new Date();
      const inicioDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).toISOString();
      const finDia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1).toISOString();

      const { data, error } = await supabase
        .from('pedidos')
        .select('id, total, estado, fecha_pedido')
        .gte('fecha_pedido', inicioDia)
        .lte('fecha_pedido', finDia)
        .neq('estado', 'cancelado')
        .order('fecha_pedido', { ascending: false });

      if (error) throw error;

      const totalHoy = data.reduce((sum, pedido) => sum + parseFloat(pedido.total || 0), 0);

      setVentasHoy({
        totalHoy,
        cantidadPedidos: data.length,
        cargando: false,
        error: null
      });

    } catch (error) {
      console.error('Error al cargar ventas del día:', error);
      setVentasHoy({
        totalHoy: 0,
        cantidadPedidos: 0,
        cargando: false,
        error: error.message
      });
    }
  };

  /**
   * 📦 Carga estadísticas avanzadas de productos
   * Incluye cálculos de stock, valor de inventario, etc.
   */
  const cargarEstadisticasProductos = async () => {
    setCargandoProductos(true);
    
    try {
      // Productos activos con sus precios y stock
      const { data: productosData, error: productosError } = await supabase
        .from('productos')
        .select('id, precio, stock, idestatus')
        .eq('idestatus', 1);

      if (productosError) throw productosError;

      // 🔍 CALCULOS AVANZADOS
      const totalActivos = productosData.length;
      const stockTotal = productosData.reduce((sum, p) => sum + (p.stock || 0), 0);
      const precioPromedio = totalActivos > 0 
        ? productosData.reduce((sum, p) => sum + (p.precio || 0), 0) / totalActivos 
        : 0;
      
      const productosAgotados = productosData.filter(p => p.stock === 0).length;
      const stockCritico = productosData.filter(p => p.stock > 0 && p.stock <= 5).length;
      const stockBajo = productosData.filter(p => p.stock > 5 && p.stock <= 10).length;
      const valorInventario = productosData.reduce((sum, p) => sum + ((p.stock || 0) * (p.precio || 0)), 0);

      // Productos inactivos
      const { data: inactivosData } = await supabase
        .from('productos')
        .select('id')
        .neq('idestatus', 1);

      setEstadisticasProductos({
        totalActivos,
        totalInactivos: inactivosData?.length || 0,
        stockTotal,
        precioPromedio: Math.round(precioPromedio),
        productosAgotados,
        stockCritico,
        stockBajo,
        valorInventario: Math.round(valorInventario),
        cargando: false
      });

      // Cargar productos con stock bajo para la tabla
      await cargarProductosStockBajo();

    } catch (error) {
      console.error('Error al cargar estadísticas de productos:', error);
      setEstadisticasProductos(prev => ({ ...prev, cargando: false }));
    }
  };

  /**
   * 🏆 Carga los productos MÁS VENDIDOS usando items_pedido
   * Consulta real con datos de ventas históricas
   */
  const cargarProductosMasVendidosReales = async () => {
    try {
      // 🔗 CONSULTA CON RELACIONES ANIDADAS
      const { data, error } = await supabase
        .from('items_pedido')
        .select(`
          cantidad,
          precio_unitario,
          pedido_id,
          productos (
            id,
            nombre,
            precio,
            stock,
            imagen,
            marcas (nombre),
            categorias (nombre)
          ),
          pedidos!inner (
            estado,
            fecha_pedido
          )
        `)
        .neq('pedidos.estado', 'cancelado')
        .limit(100); // Limitar para performance

      if (error) throw error;

      // 📊 PROCESAMIENTO DE DATOS EN FRONTEND
      const productosMap = {};
      
      data.forEach(item => {
        const producto = item.productos;
        if (!producto) return;
        
        // Crear o actualizar producto en el mapa
        if (!productosMap[producto.id]) {
          productosMap[producto.id] = {
            ...producto,
            cantidadVendida: 0,
            totalIngresos: 0,
            numPedidos: new Set(),
            ultimaVenta: null
          };
        }
        
        // Acumular estadísticas
        productosMap[producto.id].cantidadVendida += item.cantidad || 0;
        productosMap[producto.id].totalIngresos += (item.cantidad || 0) * (item.precio_unitario || producto.precio || 0);
        productosMap[producto.id].numPedidos.add(item.pedido_id);
        
        // Actualizar última venta
        const fechaPedido = new Date(item.pedidos?.fecha_pedido);
        if (!productosMap[producto.id].ultimaVenta || fechaPedido > productosMap[producto.id].ultimaVenta) {
          productosMap[producto.id].ultimaVenta = fechaPedido;
        }
      });

      // Convertir a array y ordenar por cantidad vendida
      const masVendidos = Object.values(productosMap)
        .map(p => ({
          ...p,
          numPedidos: p.numPedidos.size,
          ultimaVenta: p.ultimaVenta?.toLocaleDateString() || 'Nunca'
        }))
        .sort((a, b) => b.cantidadVendida - a.cantidadVendida)
        .slice(0, 10);

      setProductosMasVendidos(masVendidos);

    } catch (error) {
      console.error('Error al cargar productos más vendidos:', error);
      // Fallback: cargar productos destacados básicos
      await cargarProductosDestacadosBasicos();
    }
  };

  /**
   * 🛒 Carga productos en carritos (intención de compra)
   * Usa la tabla items_carrito para datos reales
   */
  const cargarProductosEnCarritosReales = async () => {
    try {
      const { data, error } = await supabase
        .from('items_carrito')
        .select(`
          cantidad,
          added_at,
          productos (
            id,
            nombre,
            precio,
            stock,
            imagen,
            marcas (nombre)
          )
        `)
        .order('added_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      const productosMap = {};
      
      data.forEach(item => {
        const producto = item.productos;
        if (!producto) return;
        
        if (!productosMap[producto.id]) {
          productosMap[producto.id] = {
            ...producto,
            totalCarrito: 0,
            ultimoAgregado: null
          };
        }
        
        productosMap[producto.id].totalCarrito += item.cantidad || 0;
        
        const fechaAgregado = new Date(item.added_at);
        if (!productosMap[producto.id].ultimoAgregado || fechaAgregado > productosMap[producto.id].ultimoAgregado) {
          productosMap[producto.id].ultimoAgregado = fechaAgregado;
        }
      });

      const enCarritos = Object.values(productosMap)
        .map(p => ({
          ...p,
          ultimoAgregado: p.ultimoAgregado?.toLocaleDateString() || 'N/A'
        }))
        .sort((a, b) => b.totalCarrito - a.totalCarrito)
        .slice(0, 10);

      setProductosEnCarritos(enCarritos);

    } catch (error) {
      console.error('Error al cargar productos en carritos:', error);
    }
  };

  /**
   * ⚠️ Carga productos con stock bajo (para tabla de alertas)
   */
  const cargarProductosStockBajo = async () => {
    try {
      const { data, error } = await supabase
        .from('productos')
        .select(`
          id,
          nombre,
          precio,
          stock,
          imagen,
          marcas (nombre),
          categorias (nombre)
        `)
        .eq('idestatus', 1)
        .lte('stock', 10)
        .order('stock', { ascending: true })
        .limit(20);

      if (error) throw error;

      setProductosStockBajo(data || []);

    } catch (error) {
      console.error('Error al cargar productos con stock bajo:', error);
    }
  };

  /**
   * 📈 Función de fallback para productos destacados
   * Se usa si hay error en la consulta compleja
   */
  const cargarProductosDestacadosBasicos = async () => {
    try {
      const { data, error } = await supabase
        .from('productos')
        .select(`
          id,
          nombre,
          precio,
          stock,
          imagen,
          marcas (nombre),
          categorias (nombre)
        `)
        .eq('idestatus', 1)
        .order('stock', { ascending: false })
        .limit(10);

      if (error) throw error;

      setProductosDestacados(data || []);

    } catch (error) {
      console.error('Error en fallback de productos destacados:', error);
    }
  };

  // ============================================
  // 3. FUNCIONES UTILITARIAS
  // ============================================

  /**
   * 📅 Formatea fecha del dólar para mostrar
   */
  const formatearFechaDolar = (fechaString) => {
    if (!fechaString) return 'N/A';
    try {
      const fecha = new Date(fechaString);
      return fecha.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return 'Fecha inválida';
    }
  };

  /**
   * 🖼️ Obtiene URL completa de imagen de producto
   */
  const obtenerUrlImagen = (nombreImagen) => {
    if (!nombreImagen) return null;
    return `${SUPABASE_URL}/storage/v1/object/public/productos/${nombreImagen}`;
  };

  /**
   * 🎨 Determina el color del badge según stock
   */
  const getColorPorStock = (stock) => {
    if (stock === 0) return 'danger';
    if (stock <= 5) return 'danger';
    if (stock <= 10) return 'warning';
    return 'success';
  };

  /**
   * 📝 Determina el texto del estado según stock
   */
  const getTextoEstado = (stock) => {
    if (stock === 0) return 'AGOTADO';
    if (stock <= 5) return 'CRÍTICO';
    if (stock <= 10) return 'BAJO';
    return 'DISPONIBLE';
  };

  // ============================================
  // 4. CÁLCULOS DERIVADOS (para UI)
  // ============================================

  // Porcentaje de stock bajo/crítico
  const porcentajeStockBajo = estadisticasProductos.totalActivos > 0 
    ? Math.round(((estadisticasProductos.stockCritico + estadisticasProductos.stockBajo) / estadisticasProductos.totalActivos) * 100)
    : 0;

  // Porcentaje de productos agotados
  const porcentajeAgotados = estadisticasProductos.totalActivos > 0 
    ? Math.round((estadisticasProductos.productosAgotados / estadisticasProductos.totalActivos) * 100)
    : 0;

  // Porcentaje de productos activos vs total
  const porcentajeActivos = estadisticasProductos.totalActivos + estadisticasProductos.totalInactivos > 0
    ? Math.round((estadisticasProductos.totalActivos / (estadisticasProductos.totalActivos + estadisticasProductos.totalInactivos)) * 100)
    : 0;

  // Porcentaje de meta de ventas diarias (ejemplo: $1000)
  const porcentajeMetaVentas = Math.min(Math.round((ventasHoy.totalHoy / 1000) * 100), 100);

  // Ticket promedio de hoy
  const ticketPromedioHoy = ventasHoy.cantidadPedidos > 0 
    ? ventasHoy.totalHoy / ventasHoy.cantidadPedidos 
    : 0;

  // ============================================
  // 5. RENDERIZADO CONDICIONAL
  // ============================================

  // Si está cargando todo
  if (cargandoGeneral) {
    return (
      <div className="text-center py-5">
        <CSpinner color="primary" />
        <p className="mt-3">Cargando dashboard completo...</p>
        <small className="text-muted">
          Obteniendo datos de productos, ventas, inventario...
        </small>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      
      {/* ============================================ */}
      {/* SECCIÓN 1: TÍTULO Y DESCRIPCIÓN */}
      {/* ============================================ */}
      <div className="mb-4">
        <h1 className="display-6 fw-bold">📊 Dashboard de Administración</h1>
        <p className="text-muted">
          Panel de control completo para monitorear ventas, inventario y métricas clave del e-commerce.
          <span className="badge bg-info ms-2">Tiempo real</span>
        </p>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 2: KPI's PRINCIPALES (Widgets Stats F) */}
      {/* ============================================ */}
      <div className="mb-5">
        <h4 className="mb-3">
          <CIcon icon={cilSpeedometer} className="me-2" />
          KPIs del Sistema
        </h4>
        <CRow>
          <CCol xs={6} lg={4} xxl={2} className='mb-3'>
            <CWidgetStatsF
              icon={<CIcon icon={cilBasket} size="xl" />}
              title="Productos"
              value={stats.totalProductos}
              color="primary"
            />
          </CCol>

          <CCol xs={6} lg={4} xxl={2} className='mb-3'>
            <CWidgetStatsF
              icon={<CIcon icon={cilTags} size="xl" />}
              title="Categorías"
              value={stats.totalCategorias}
              color="info"
            />
          </CCol>

          <CCol xs={6} lg={4} xxl={2} className='mb-3'>
            <CWidgetStatsF
              icon={<CIcon icon={cilPeople} size="xl" />}
              title="Marcas"
              value={stats.totalMarcas}
              color="warning"
            />
          </CCol>

          <CCol xs={6} lg={4} xxl={2} className='mb-3'>
            <CWidgetStatsF
              icon={<CIcon icon={cilCart} size="xl" />}
              title="Pedidos"
              value={stats.totalPedidos}
              color="danger"
            />
          </CCol>

          <CCol xs={6} lg={4} xxl={2} className='mb-3'>
            <CWidgetStatsF
              icon={<CIcon icon={cilUser} size="xl" />}
              title="Usuarios"
              value={stats.totalUsuarios}
              color="success"
            />
          </CCol>

          <CCol xs={6} lg={4} xxl={2} className='mb-3'>
            <CWidgetStatsF
              icon={<CIcon icon={cilMoney} size="xl" />}
              title="Dólar"
              value={`$${stats.dolarHoy}`}
              color="secondary"
            />
          </CCol>
        </CRow>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 3: VENTAS DEL DÍA */}
      {/* ============================================ */}
      <div className="mb-5">
        <h4 className="mb-3">
          <CIcon icon={cilGraph} className="me-2" />
          📈 Ventas del Día
          <CBadge color="info" className="ms-2">Hoy</CBadge>
        </h4>
        
        {ventasHoy.cargando ? (
          <CAlert color="info">
            <CSpinner size="sm" className="me-2" />
            Cargando ventas del día...
          </CAlert>
        ) : (
          <CRow>
            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsB
                className="mb-3"
                color="success"
                progress={{ color: 'info', value: porcentajeMetaVentas }}
                icon={<CIcon icon={cilDollar} size="xl" />}
                text={`${ventasHoy.cantidadPedidos} pedidos • Meta: $1,000`}
                title="Total Ventas Hoy"
                value={`$${ventasHoy.totalHoy.toLocaleString('es-ES', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}`}
              />
            </CCol>

            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsB
                className="mb-3"
                color="info"
                inverse
                progress={{ color: 'warning', value: Math.min(Math.round((ventasHoy.cantidadPedidos / 10) * 100), 100) }}
                icon={<CIcon icon={cilCart} size="xl" />}
                text={`$${ventasHoy.totalHoy.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`}
                title="Pedidos Hoy"
                value={ventasHoy.cantidadPedidos}
              />
            </CCol>

            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsB
                className="mb-3"
                color="warning"
                progress={{ color: 'primary', value: 75 }}
                icon={<CIcon icon={cilCalculator} size="xl" />}
                text="Ticket promedio por pedido"
                title="Ticket Promedio"
                value={`$${ticketPromedioHoy.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`}
              />
            </CCol>

            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsB
                className="mb-3"
                color="primary"
                inverse
                progress={{ value: 75 }}
                icon={<CIcon icon={cilMoney} size="xl" />}
                text="Conversión a moneda local"
                title="Ventas en Bs"
                value={`Bs ${(ventasHoy.totalHoy * stats.dolarHoy).toLocaleString('es-ES', { 
                  minimumFractionDigits: 2 
                })}`}
              />
            </CCol>
          </CRow>
        )}
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 4: ESTADÍSTICAS DE PRODUCTOS */}
      {/* ============================================ */}
      <div className="mb-5">
        <h4 className="mb-3">
          <CIcon icon={cilListRich} className="me-2" />
          📦 Análisis de Inventario
        </h4>
        
        {estadisticasProductos.cargando ? (
          <CAlert color="info">
            <CSpinner size="sm" className="me-2" />
            Analizando inventario...
          </CAlert>
        ) : (
          <CRow>
            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsF
                icon={<CIcon icon={cilBasket} size="xl" />}
                title="Productos Activos"
                value={estadisticasProductos.totalActivos}
                color="primary"
              />
            </CCol>

            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsF
                icon={<CIcon icon={cilStorage} size="xl" />}
                title="Stock Total"
                value={estadisticasProductos.stockTotal.toLocaleString()}
                color="info"
              />
            </CCol>

            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsF
                icon={<CIcon icon={cilWarning} size="xl" />}
                title="Stock Crítico"
                value={estadisticasProductos.stockCritico}
                color="danger"
              />
            </CCol>

            <CCol xs={12} md={6} lg={3} className='mb-3'>
              <CWidgetStatsF
                icon={<CIcon icon={cilTags} size="xl" />}
                title="Valor Inventario"
                value={`$${estadisticasProductos.valorInventario.toLocaleString()}`}
                color="success"
              />
            </CCol>
          </CRow>
        )}
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 5: ALERTAS DE INVENTARIO */}
      {/* ============================================ */}
      <div className="mb-5">
        <h4 className="mb-3">
          <CIcon icon={cilWarning} className="me-2" />
          ⚠️ Alertas del Sistema
        </h4>
        
        <CRow>
          <CCol xs={12} md={6} lg={3} className='mb-3'>
            <CWidgetStatsB
              className="mb-3"
              color="danger"
              progress={{ color: 'danger', value: porcentajeStockBajo }}
              icon={<CIcon icon={cilWarning} size="xl" />}
              text={`${estadisticasProductos.stockCritico + estadisticasProductos.stockBajo} productos afectados`}
              title="Stock Bajo/Crítico"
              value={`${porcentajeStockBajo}%`}
            />
          </CCol>

          <CCol xs={12} md={6} lg={3} className='mb-3'>
            <CWidgetStatsB
              className="mb-3"
              color="warning"
              progress={{ color: 'warning', value: porcentajeAgotados }}
              icon={<CIcon icon={cilXCircle} size="xl" />}
              text={`${estadisticasProductos.productosAgotados} productos sin stock`}
              title="Productos Agotados"
              value={`${porcentajeAgotados}%`}
            />
          </CCol>

          <CCol xs={12} md={6} lg={3} className='mb-3'>
            <CWidgetStatsB
              className="mb-3"
              color="info"
              inverse
              progress={{ value: 65 }}
              icon={<CIcon icon={cilChart} size="xl" />}
              text={`Precio promedio: $${estadisticasProductos.precioPromedio}`}
              title="Precio Promedio"
              value={`$${estadisticasProductos.precioPromedio}`}
            />
          </CCol>

          <CCol xs={12} md={6} lg={3} className='mb-3'>
            <CWidgetStatsB
              className="mb-3"
              color="success"
              progress={{ color: 'primary', value: 85 }}
              icon={<CIcon icon={cilStar} size="xl" />}
              text={`${estadisticasProductos.totalInactivos} productos inactivos`}
              title="Productos Activos"
              value={`${porcentajeActivos}%`}
            />
          </CCol>
        </CRow>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 6: PRODUCTOS MÁS VENDIDOS (CON DATOS REALES) */}
      {/* ============================================ */}
      <div className="mb-5">
        <CCard>
          <CCardHeader className="bg-primary text-white">
            <h5 className="mb-0 d-flex align-items-center">
              <CIcon icon={cilFire} className="me-2" />
              🏆 Top 10 Productos Más Vendidos
              <CBadge color="warning" className="ms-2">Datos Reales</CBadge>
            </h5>
          </CCardHeader>
          <CCardBody>
            {productosMasVendidos.length === 0 ? (
              <CAlert color="info">
                No hay datos de ventas disponibles aún. Los pedidos aparecerán aquí cuando se realicen ventas.
              </CAlert>
            ) : (
              <CTable striped hover responsive>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell>#</CTableHeaderCell>
                    <CTableHeaderCell>Producto</CTableHeaderCell>
                    <CTableHeaderCell>Vendidos</CTableHeaderCell>
                    <CTableHeaderCell>Ingresos</CTableHeaderCell>
                    <CTableHeaderCell>Stock</CTableHeaderCell>
                    <CTableHeaderCell>Última Venta</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {productosMasVendidos.map((producto, index) => (
                    <CTableRow key={producto.id}>
                      <CTableDataCell>
                        <CBadge color="primary">{index + 1}</CBadge>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div className="d-flex align-items-center">
                          {producto.imagen && (
                            <img 
                              src={obtenerUrlImagen(producto.imagen)} 
                              alt={producto.nombre}
                              className="me-2"
                              style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                              onError={(e) => e.target.style.display = 'none'}
                            />
                          )}
                          <div>
                            <strong>{producto.nombre}</strong>
                            <div className="small text-muted">
                              {producto.marcas?.nombre} • {producto.categorias?.nombre}
                            </div>
                          </div>
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <div>
                          <strong>{producto.cantidadVendida}</strong> unid.
                          <div className="small text-muted">
                            en {producto.numPedidos} pedidos
                          </div>
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <strong>${producto.totalIngresos?.toLocaleString()}</strong>
                        <div className="small text-muted">
                          ${producto.precio?.toLocaleString()} c/u
                        </div>
                      </CTableDataCell>
                      <CTableDataCell>
                        <CTooltip content={`${producto.stock} unidades disponibles`}>
                          <CBadge color={getColorPorStock(producto.stock)}>
                            {producto.stock}
                          </CBadge>
                        </CTooltip>
                      </CTableDataCell>
                      <CTableDataCell>
                        <small>{producto.ultimaVenta}</small>
                      </CTableDataCell>
                    </CTableRow>
                  ))}
                </CTableBody>
              </CTable>
            )}
          </CCardBody>
        </CCard>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 7: PRODUCTOS EN CARRITOS */}
      {/* ============================================ */}
      <div className="mb-5">
        <CCard className="border-info">
          <CCardHeader className="bg-info text-white">
            <h5 className="mb-0 d-flex align-items-center">
              <CIcon icon={cilCart} className="me-2" />
              🛒 Productos en Carritos (Intención de Compra)
              <CBadge color="danger" className="ms-2">Interés Actual</CBadge>
            </h5>
          </CCardHeader>
          <CCardBody>
            {productosEnCarritos.length === 0 ? (
              <CAlert color="info">
                No hay productos en carritos actualmente. Cuando los usuarios agreguen productos, aparecerán aquí.
              </CAlert>
            ) : (
              <CRow>
                {productosEnCarritos.slice(0, 6).map(producto => (
                  <CCol xs={12} md={6} lg={4} key={producto.id} className="mb-3">
                    <CCard>
                      <CCardBody>
                        <div className="d-flex align-items-center mb-3">
                          {producto.imagen && (
                            <img 
                              src={obtenerUrlImagen(producto.imagen)} 
                              alt={producto.nombre}
                              style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '4px' }}
                              className="me-3"
                              onError={(e) => e.target.style.display = 'none'}
                            />
                          )}
                          <div>
                            <h6 className="mb-0">{producto.nombre}</h6>
                            <small className="text-muted">{producto.marcas?.nombre}</small>
                          </div>
                        </div>
                        
                        <div className="d-flex justify-content-between mb-2">
                          <span>En carritos:</span>
                          <strong>
                            <CBadge color="info">{producto.totalCarrito}</CBadge> unidades
                          </strong>
                        </div>
                        
                        <div className="d-flex justify-content-between mb-2">
                          <span>Stock disponible:</span>
                          <CBadge color={getColorPorStock(producto.stock)}>
                            {producto.stock}
                          </CBadge>
                        </div>
                        
                        <div className="d-flex justify-content-between mb-3">
                          <span>Precio:</span>
                          <strong>${producto.precio?.toLocaleString()}</strong>
                        </div>
                        
                        <CButton 
                          color="primary" 
                          size="sm" 
                          className="w-100"
                          onClick={() => console.log(`Ver detalles de ${producto.nombre}`)}
                        >
                          <CIcon icon={cilChart} className="me-1" />
                          Ver Análisis
                        </CButton>
                      </CCardBody>
                    </CCard>
                  </CCol>
                ))}
              </CRow>
            )}
          </CCardBody>
        </CCard>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 8: ALERTAS DE STOCK BAJO */}
      {/* ============================================ */}
      <div className="mb-5">
        <CCard className="border-warning">
          <CCardHeader className="bg-warning text-dark">
            <h5 className="mb-0 d-flex align-items-center">
              <CIcon icon={cilWarning} className="me-2" />
              ⚠️ Productos con Stock Bajo (Necesitan Atención)
              <CBadge color="danger" className="ms-2">Urgente</CBadge>
            </h5>
          </CCardHeader>
          <CCardBody>
            {productosStockBajo.length === 0 ? (
              <CAlert color="success" className="mb-0">
                ✅ ¡Excelente! No hay productos con stock bajo.
              </CAlert>
            ) : (
              <CTable striped hover responsive>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell>Nivel</CTableHeaderCell>
                    <CTableHeaderCell>Producto</CTableHeaderCell>
                    <CTableHeaderCell>Stock</CTableHeaderCell>
                    <CTableHeaderCell>Valor en Stock</CTableHeaderCell>
                    <CTableHeaderCell>Acción Recomendada</CTableHeaderCell>
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {productosStockBajo.map(producto => {
                    const nivelAlerta = getTextoEstado(producto.stock);
                    const colorAlerta = getColorPorStock(producto.stock);
                    const accionRecomendada = producto.stock === 0 ? 'REPONER URGENTE' :
                                            producto.stock <= 5 ? 'Reponer en 48h' : 'Monitorear';
                    const valorStock = (producto.precio || 0) * (producto.stock || 0);

                    return (
                      <CTableRow key={producto.id}>
                        <CTableDataCell>
                          <CBadge color={colorAlerta}>{nivelAlerta}</CBadge>
                        </CTableDataCell>
                        <CTableDataCell>
                          <div className="d-flex align-items-center">
                            {producto.imagen && (
                              <img 
                                src={obtenerUrlImagen(producto.imagen)} 
                                alt={producto.nombre}
                                className="me-2"
                                style={{ width: '30px', height: '30px', objectFit: 'cover', borderRadius: '4px' }}
                                onError={(e) => e.target.style.display = 'none'}
                              />
                            )}
                            <div>
                              <strong>{producto.nombre}</strong>
                              <div className="small text-muted">
                                {producto.marcas?.nombre} • {producto.categorias?.nombre}
                              </div>
                            </div>
                          </div>
                        </CTableDataCell>
                        <CTableDataCell>
                          <div className="d-flex align-items-center">
                            <span className="me-2">{producto.stock} unid.</span>
                            <CProgress 
                              className="flex-grow-1" 
                              style={{ height: '8px' }}
                              color={colorAlerta}
                              value={producto.stock <= 10 ? (producto.stock * 10) : 100}
                            />
                          </div>
                        </CTableDataCell>
                        <CTableDataCell>
                          <div className="text-nowrap">
                            <div>${valorStock.toLocaleString()}</div>
                            <div className="small text-muted">
                              ${producto.precio?.toLocaleString()} c/u
                            </div>
                          </div>
                        </CTableDataCell>
                        <CTableDataCell>
                          <CButton 
                            color={colorAlerta} 
                            size="sm"
                            onClick={() => alert(`Acción: ${accionRecomendada} para ${producto.nombre}`)}
                          >
                            {accionRecomendada}
                          </CButton>
                        </CTableDataCell>
                      </CTableRow>
                    );
                  })}
                </CTableBody>
              </CTable>
            )}
          </CCardBody>
        </CCard>
      </div>

      {/* ============================================ */}
      {/* SECCIÓN 9: RESUMEN Y RECOMENDACIONES */}
      {/* ============================================ */}
      <div className="mb-4">
        <CRow>
          <CCol xs={12} md={6} className='mb-3'>
            <CCard className="border-danger">
              <CCardHeader className="bg-danger text-white">
                <h6 className="mb-0">🚨 Resumen de Alertas Críticas</h6>
              </CCardHeader>
              <CCardBody>
                <ul className="list-unstyled mb-0">
                  <li className="mb-2">
                    <strong>Productos agotados:</strong> {estadisticasProductos.productosAgotados}
                  </li>
                  <li className="mb-2">
                    <strong>Stock crítico (≤5 unidades):</strong> {estadisticasProductos.stockCritico}
                  </li>
                  <li className="mb-2">
                    <strong>Stock bajo (6-10 unidades):</strong> {estadisticasProductos.stockBajo}
                  </li>
                  <li>
                    <strong>Productos inactivos:</strong> {estadisticasProductos.totalInactivos}
                  </li>
                </ul>
              </CCardBody>
            </CCard>
          </CCol>

          <CCol xs={12} md={6} className='mb-3'>
            <CCard className="border-success">
              <CCardHeader className="bg-success text-white">
                <h6 className="mb-0">📈 Recomendaciones del Sistema</h6>
              </CCardHeader>
              <CCardBody>
                <ul className="list-unstyled mb-0">
                  <li className="mb-2">
                    <strong>Ventas hoy:</strong> ${ventasHoy.totalHoy.toLocaleString()} ({ventasHoy.cantidadPedidos} pedidos)
                  </li>
                  <li className="mb-2">
                    <strong>Ticket promedio:</strong> ${ticketPromedioHoy.toLocaleString('es-ES', { minimumFractionDigits: 2 })}
                  </li>
                  <li className="mb-2">
                    <strong>Valor inventario:</strong> ${estadisticasProductos.valorInventario.toLocaleString()}
                  </li>
                  <li>
                    <strong>Productos activos:</strong> {estadisticasProductos.totalActivos} ({porcentajeActivos}% del total)
                  </li>
                </ul>
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      </div>

      {/* ============================================ */}
      {/* PIE DE PÁGINA INFORMATIVO */}
      {/* ============================================ */}
      <div className="mt-5 pt-3 border-top text-center text-muted small">
        <p className="mb-1">
          🚀 Dashboard desarrollado con React + Supabase + CoreUI
        </p>
        <p className="mb-0">
          Última actualización: {new Date().toLocaleString('es-ES')} • 
          Datos en tiempo real • 
          <CBadge color="info" className="ms-1">Producción</CBadge>
        </p>
      </div>

    </div>
  );
};

export default DashboardDam;