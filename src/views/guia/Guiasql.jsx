import React, { useState, useEffect } from 'react';
import './SupabaseGuide.css';

const Guiasql = () => {
  const [activeTab, setActiveTab] = useState('configuracion');
  const [codeExamples, setCodeExamples] = useState({});
  const [showCopied, setShowCopied] = useState('');

  // Datos de ejemplo para demostración
  const sampleData = {
    productos: [
      { id: 1, nombre: 'Producto A', precio: 100, stock: 50 },
      { id: 2, nombre: 'Producto B', precio: 200, stock: 30 }
    ],
    usuarios: [
      { id: 1, nombre: 'Juan Pérez', email: 'juan@email.com' }
    ]
  };

  // Configuración inicial de Supabase
  useEffect(() => {
    const examples = {
      instalacion: `// 1. Instalar Supabase
npm install @supabase/supabase-js

// 2. Crear archivo de configuración
// supabaseClient.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);`,

      consultaProductos: `// Consultar productos con filtros
const { data: productos, error } = await supabase
  .from('productos')
  .select(\`
    id,
    nombre,
    precio,
    stock,
    imagen,
    categorias (nombre),
    marcas (nombre)
  \`)
  .eq('idestatus', 1)  // Solo activos
  .gte('stock', 1)     // Con stock disponible
  .order('nombre', { ascending: true })
  .limit(10);

if (error) {
  console.error('Error:', error);
  return [];
}

return productos;`,

      insertarUsuario: `// Insertar nuevo usuario
const { data, error } = await supabase
  .from('usuarios')
  .insert([
    {
      nombre: 'María García',
      email: 'maria@email.com',
      telefono: '123456789'
    }
  ])
  .select();  // Retorna el registro insertado

if (error) {
  if (error.code === '23505') {
    alert('El email ya está registrado');
  }
  console.error('Error:', error);
  return null;
}

return data;`,

      actualizarProducto: `// Actualizar producto
const { data, error } = await supabase
  .from('productos')
  .update({ 
    precio: 150,
    stock: stock - 1 
  })
  .eq('id', productoId)
  .select();

if (error) {
  console.error('Error:', error);
  return null;
}

return data;`,

      carritoUsuario: `// Obtener carrito de usuario con sus items
const { data: carrito, error } = await supabase
  .from('carritos')
  .select(\`
    id,
    created_at,
    items_carrito (
      id,
      cantidad,
      productos (
        id,
        nombre,
        precio,
        imagen
      )
    )
  \`)
  .eq('usuario_id', usuarioId)
  .single();  // Espera un solo resultado

if (error) {
  console.error('Error:', error);
  return null;
}

// Calcular total del carrito
const total = carrito?.items_carrito?.reduce((sum, item) => {
  return sum + (item.productos.precio * item.cantidad);
}, 0) || 0;

return { carrito, total };`,

      pedidosCompletos: `// Consultar pedidos con relaciones complejas
const { data: pedidos, error } = await supabase
  .from('pedidos')
  .select(\`
    id,
    fecha_pedido,
    total,
    estado,
    metodo_pago,
    items_pedido (
      cantidad,
      precio_unitario,
      productos (
        nombre,
        imagen
      )
    ),
    usuarios (nombre, email)
  \`)
  .eq('usuario_id', usuarioId)
  .order('fecha_pedido', { ascending: false });

if (error) {
  console.error('Error:', error);
  return [];
}

return pedidos;`,

      suscripcionTiempoReal: `// Suscripción en tiempo real a cambios
import { useEffect } from 'react';

function usePedidosEnTiempoReal(usuarioId) {
  useEffect(() => {
    const channel = supabase
      .channel('cambios-pedidos')
      .on(
        'postgres_changes',
        {
          event: '*',  // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'pedidos',
          filter: \`usuario_id=eq.\${usuarioId}\`
        },
        (payload) => {
          console.log('Cambio detectado:', payload);
          // Actualizar estado aquí
        }
      )
      .subscribe();

    // Limpiar suscripción
    return () => {
      supabase.removeChannel(channel);
    };
  }, [usuarioId]);
}`,

      autenticacion: `// Autenticación con Supabase
import { supabase } from './supabaseClient';

// 1. Registro de usuario
const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
  email: 'usuario@email.com',
  password: 'password123'
});

// 2. Inicio de sesión
const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
  email: 'usuario@email.com',
  password: 'password123'
});

// 3. Cerrar sesión
const { error } = await supabase.auth.signOut();

// 4. Obtener sesión actual
const { data: { session } } = await supabase.auth.getSession();`
    };
    
    setCodeExamples(examples);
  }, []);

  // Función para copiar código
  const copyToClipboard = (code, key) => {
    navigator.clipboard.writeText(code);
    setShowCopied(key);
    setTimeout(() => setShowCopied(''), 2000);
  };

  // Mapeo de tablas importantes
  const importantTables = [
    {
      table: 'productos',
      columns: ['id', 'nombre', 'precio', 'stock', 'imagen', 'idcategoria', 'idmarca'],
      description: 'Tabla principal de productos del e-commerce'
    },
    {
      table: 'usuarios',
      columns: ['id', 'nombre', 'email', 'telefono', 'created_at'],
      description: 'Usuarios registrados en la plataforma'
    },
    {
      table: 'carritos & items_carrito',
      columns: ['usuario_id', 'producto_id', 'cantidad', 'added_at'],
      description: 'Sistema de carrito de compras con relaciones'
    },
    {
      table: 'pedidos & items_pedido',
      columns: ['usuario_id', 'total', 'estado', 'metodo_pago', 'tasa_dolar_usada'],
      description: 'Historial de pedidos realizados con items detallados'
    }
  ];

  return (
    <div className="container-fluid py-4">
      <header className="mb-5 text-center">
        <h1 className="display-4 fw-bold text-primary">
          <i className="bi bi-database me-3"></i>
          Guía Completa de Supabase + React
        </h1>
        <p className="lead text-muted">
          Aprende a conectar React con tu base de datos MySQL usando Supabase
        </p>
        <div className="row justify-content-center mt-4">
          <div className="col-md-8">
            <div className="card border-info">
              <div className="card-body">
                <h5 className="card-title text-info">
                  <i className="bi bi-lightbulb me-2"></i>
                  Base de datos detectada
                </h5>
                <p className="card-text">
                  Estructura SQL detectada: <strong>8 tablas principales</strong> con relaciones completas para e-commerce
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="row">
        {/* Navegación lateral */}
        <div className="col-lg-3 mb-4">
          <div className="card shadow-sm sticky-top" style={{ top: '20px' }}>
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0">
                <i className="bi bi-list me-2"></i>
                Contenido de la Guía
              </h5>
            </div>
            <div className="list-group list-group-flush">
              <button 
                className={`list-group-item list-group-item-action ${activeTab === 'configuracion' ? 'active' : ''}`}
                onClick={() => setActiveTab('configuracion')}
              >
                <i className="bi bi-gear me-2"></i>
                Configuración
              </button>
              <button 
                className={`list-group-item list-group-item-action ${activeTab === 'consultas' ? 'active' : ''}`}
                onClick={() => setActiveTab('consultas')}
              >
                <i className="bi bi-search me-2"></i>
                Consultas
              </button>
              <button 
                className={`list-group-item list-group-item-action ${activeTab === 'crud' ? 'active' : ''}`}
                onClick={() => setActiveTab('crud')}
              >
                <i className="bi bi-pencil-square me-2"></i>
                Operaciones CRUD
              </button>
              <button 
                className={`list-group-item list-group-item-action ${activeTab === 'relaciones' ? 'active' : ''}`}
                onClick={() => setActiveTab('relaciones')}
              >
                <i className="bi bi-diagram-3 me-2"></i>
                Relaciones
              </button>
              <button 
                className={`list-group-item list-group-item-action ${activeTab === 'tiempo-real' ? 'active' : ''}`}
                onClick={() => setActiveTab('tiempo-real')}
              >
                <i className="bi bi-lightning me-2"></i>
                Tiempo Real
              </button>
              <button 
                className={`list-group-item list-group-item-action ${activeTab === 'autenticacion' ? 'active' : ''}`}
                onClick={() => setActiveTab('autenticacion')}
              >
                <i className="bi bi-shield-lock me-2"></i>
                Autenticación
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="card shadow-sm mt-4">
            <div className="card-body">
              <h6 className="card-title">
                <i className="bi bi-bar-chart me-2"></i>
                Estadísticas BD
              </h6>
              <ul className="list-unstyled mb-0">
                <li className="mb-2">
                  <small className="text-muted">Tablas:</small>
                  <span className="badge bg-info float-end">8</span>
                </li>
                <li className="mb-2">
                  <small className="text-muted">Relaciones:</small>
                  <span className="badge bg-info float-end">7</span>
                </li>
                <li>
                  <small className="text-muted">CRUD Completo:</small>
                  <span className="badge bg-success float-end">✓</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Contenido principal */}
        <div className="col-lg-9">
          <div className="card shadow">
            <div className="card-body p-4">
              
              {/* Pestaña: Configuración */}
              {activeTab === 'configuracion' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-gear me-2"></i>
                    Configuración Inicial
                  </h2>
                  
                  <div className="alert alert-info">
                    <h5 className="alert-heading">
                      <i className="bi bi-info-circle me-2"></i>
                      Prerrequisitos
                    </h5>
                    <ul className="mb-0">
                      <li>Proyecto Supabase creado</li>
                      <li>Tablas importadas (estructura SQL proporcionada)</li>
                      <li>API Keys de Supabase disponibles</li>
                    </ul>
                  </div>

                  <div className="card mb-4">
                    <div className="card-header bg-black d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">Configuración del Cliente Supabase</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.instalacion, 'instalacion')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'instalacion' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded">
                        <code>{codeExamples.instalacion}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-warning text-dark">
                          <h6 className="mb-0">
                            <i className="bi bi-exclamation-triangle me-2"></i>
                            Variables de Entorno
                          </h6>
                        </div>
                        <div className="card-body">
                          <pre className="bg-black p-3 rounded">
                            <code>.env.local<br/>
REACT_APP_SUPABASE_URL=https://tuproyecto.supabase.co<br/>
REACT_APP_SUPABASE_ANON_KEY=tu_clave_anon_publica<br/>
REACT_APP_SUPABASE_SERVICE_KEY=tu_clave_service_privada</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-success text-white">
                          <h6 className="mb-0">
                            <i className="bi bi-check-circle me-2"></i>
                            Buenas Prácticas
                          </h6>
                        </div>
                        <div className="card-body">
                          <ul>
                            <li>Nunca commitear keys en código</li>
                            <li>Usar diferentes keys para entornos</li>
                            <li>Configurar RLS en Supabase</li>
                            <li>Validar siempre respuestas del servidor</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pestaña: Consultas */}
              {activeTab === 'consultas' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-search me-2"></i>
                    Consultas a la Base de Datos
                  </h2>
                  
                  <div className="card mb-4">
                    <div className="card-header bg-black d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">Consulta de Productos con Filtros</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.consultaProductos, 'consultaProductos')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'consultaProductos' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded">
                        <code>{codeExamples.consultaProductos}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="row mb-4">
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-secondary text-white">
                          <h6 className="mb-0">Métodos de Filtrado Comunes</h6>
                        </div>
                        <div className="card-body">
                          <div className="table-responsive">
                            <table className="table table-sm">
                              <tbody>
                                <tr>
                                  <td><code>.eq('columna', valor)</code></td>
                                  <td>Igual a</td>
                                </tr>
                                <tr>
                                  <td><code>.neq('columna', valor)</code></td>
                                  <td>No igual a</td>
                                </tr>
                                <tr>
                                  <td><code>.gt('columna', valor)</code></td>
                                  <td>Mayor que</td>
                                </tr>
                                <tr>
                                  <td><code>.lt('columna', valor)</code></td>
                                  <td>Menor que</td>
                                </tr>
                                <tr>
                                  <td><code>.like('columna', '%patron%')</code></td>
                                  <td>Búsqueda por patrón</td>
                                </tr>
                                <tr>
                                  <td><code>.in('columna', [array])</code></td>
                                  <td>En lista de valores</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-secondary text-white">
                          <h6 className="mb-0">Métodos de Ordenamiento</h6>
                        </div>
                        <div className="card-body">
                          <div className="table-responsive">
                            <table className="table table-sm">
                              <tbody>
                                <tr>
                                  <td><code>.order('columna')</code></td>
                                  <td>Ascendente (default)</td>
                                </tr>
                                <tr>
                                  <td><code>.order('columna', {`{ascending: false}`}</code></td>
                                  <td>Descendente</td>
                                </tr>
                                <tr>
                                  <td><code>.order('columna', {`{nullsFirst: true}`}</code></td>
                                  <td>NULLs primero</td>
                                </tr>
                                <tr>
                                  <td><code>.limit(10)</code></td>
                                  <td>Limitar resultados</td>
                                </tr>
                                <tr>
                                  <td><code>.range(0, 9)</code></td>
                                  <td>Paginación</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pestaña: CRUD */}
              {activeTab === 'crud' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-pencil-square me-2"></i>
                    Operaciones CRUD Completas
                  </h2>
                  
                  <div className="row mb-4">
                    <div className="col-md-4">
                      <div className="card h-100 border-success">
                        <div className="card-header bg-success text-white">
                          <h6 className="mb-0">CREATE - Insertar</h6>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.insertarUsuario}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="card h-100 border-primary">
                        <div className="card-header bg-primary text-white">
                          <h6 className="mb-0">UPDATE - Actualizar</h6>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{codeExamples.actualizarProducto}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-4">
                      <div className="card h-100 border-danger">
                        <div className="card-header bg-danger text-white">
                          <h6 className="mb-0">DELETE - Eliminar</h6>
                        </div>
                        <div className="card-body">
                          <pre className="bg-dark text-light p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{`// Eliminar item del carrito
const { error } = await supabase
  .from('items_carrito')
  .delete()
  .eq('id', itemId)
  .eq('usuario_id', usuarioId); // Seguridad extra

if (error) {
  console.error('Error al eliminar:', error);
  return false;
}

return true;`}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-warning">
                    <h5 className="alert-heading">
                      <i className="bi bi-exclamation-triangle me-2"></i>
                      Importante: Manejo de Errores
                    </h5>
                    <p className="mb-0">
                      Siempre maneja los errores en operaciones CRUD. Supabase devuelve códigos de error específicos:
                    </p>
                    <ul className="mt-2 mb-0">
                      <li><strong>23505:</strong> Violación de unicidad (duplicado)</li>
                      <li><strong>23503:</strong> Violación de clave foránea</li>
                      <li><strong>42501:</strong> Permiso denegado (RLS)</li>
                    </ul>
                  </div>
                </div>
              )}

              {/* Pestaña: Relaciones */}
              {activeTab === 'relaciones' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-diagram-3 me-2"></i>
                    Trabajar con Relaciones
                  </h2>
                  
                  <div className="card mb-4">
                    <div className="card-header bg-black d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">Carrito con Items y Productos (3 niveles)</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.carritoUsuario, 'carritoUsuario')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'carritoUsuario' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded">
                        <code>{codeExamples.carritoUsuario}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="card mb-4">
                    <div className="card-header bg-black">
                      <h5 className="mb-0">Estructura de Tablas Clave</h5>
                    </div>
                    <div className="card-body">
                      <div className="row">
                        {importantTables.map((table, index) => (
                          <div className="col-md-6 mb-3" key={index}>
                            <div className="card h-100">
                              <div className="card-header bg-info text-white">
                                <h6 className="mb-0">{table.table}</h6>
                              </div>
                              <div className="card-body">
                                <p className="card-text small">{table.description}</p>
                                <div className="mt-2">
                                  {table.columns.map((col, idx) => (
                                    <span key={idx} className="badge bg-secondary me-1 mb-1">
                                      {col}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-info">
                    <h5 className="alert-heading">
                      <i className="bi bi-arrow-left-right me-2"></i>
                      Tipos de Relaciones en tu BD
                    </h5>
                    <div className="row mt-2">
                      <div className="col-md-4">
                        <strong>1:1</strong>
                        <ul className="mb-0">
                          <li>carritos → usuarios</li>
                        </ul>
                      </div>
                      <div className="col-md-4">
                        <strong>1:N</strong>
                        <ul className="mb-0">
                          <li>usuarios → pedidos</li>
                          <li>categorias → productos</li>
                        </ul>
                      </div>
                      <div className="col-md-4">
                        <strong>N:M</strong>
                        <ul className="mb-0">
                          <li>pedidos → productos (via items_pedido)</li>
                          <li>carritos → productos (via items_carrito)</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pestaña: Tiempo Real */}
              {activeTab === 'tiempo-real' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-lightning me-2"></i>
                    Suscripciones en Tiempo Real
                  </h2>
                  
                  <div className="card mb-4">
                    <div className="card-header bg-black d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">Hook para Pedidos en Tiempo Real</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.suscripcionTiempoReal, 'suscripcionTiempoReal')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'suscripcionTiempoReal' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded">
                        <code>{codeExamples.suscripcionTiempoReal}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-dark text-white">
                          <h6 className="mb-0">Eventos Disponibles</h6>
                        </div>
                        <div className="card-body">
                          <table className="table table-sm">
                            <tbody>
                              <tr>
                                <td><span className="badge bg-success">INSERT</span></td>
                                <td>Nuevo registro creado</td>
                              </tr>
                              <tr>
                                <td><span className="badge bg-primary">UPDATE</span></td>
                                <td>Registro actualizado</td>
                              </tr>
                              <tr>
                                <td><span className="badge bg-danger">DELETE</span></td>
                                <td>Registro eliminado</td>
                              </tr>
                              <tr>
                                <td><span className="badge bg-warning">*</span></td>
                                <td>Todos los eventos</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-dark text-white">
                          <h6 className="mb-0">Casos de Uso Comunes</h6>
                        </div>
                        <div className="card-body">
                          <ul>
                            <li>Actualización de stock en tiempo real</li>
                            <li>Notificaciones de nuevos pedidos</li>
                            <li>Chat en tiempo real</li>
                            <li>Monitoreo de actividad</li>
                            <li>Dashboard en vivo</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Pestaña: Autenticación */}
              {activeTab === 'autenticacion' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-shield-lock me-2"></i>
                    Autenticación y Seguridad
                  </h2>
                  
                  <div className="card mb-4">
                    <div className="card-header bg-black d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">Sistema de Autenticación</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.autenticacion, 'autenticacion')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'autenticacion' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded">
                        <code>{codeExamples.autenticacion}</code>
                      </pre>
                    </div>
                  </div>

                  <div className="row mb-4">
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-danger text-white">
                          <h6 className="mb-0">
                            <i className="bi bi-shield-exclamation me-2"></i>
                            Row Level Security (RLS)
                          </h6>
                        </div>
                        <div className="card-body">
                          <p>Supabase incluye RLS. Ejemplo para tu tabla carritos:</p>
                          <pre className="bg-black p-3 rounded">
                            <code>{`-- Política: Usuarios solo ven su carrito
CREATE POLICY "Users can view own cart"
ON carritos
FOR SELECT
USING (auth.uid() = usuario_id);`}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="card h-100">
                        <div className="card-header bg-success text-white">
                          <h6 className="mb-0">
                            <i className="bi bi-person-check me-2"></i>
                            Hook de Autenticación
                          </h6>
                        </div>
                        <div className="card-body">
                          <pre className="bg-black p-3 rounded" style={{ fontSize: '0.8rem' }}>
                            <code>{`// useAuth.js - Hook personalizado
import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Obtener sesión actual
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Escuchar cambios en autenticación
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return { user, loading };
}`}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer con recursos adicionales */}
          <div className="mt-4">
            <div className="card">
              <div className="card-body text-center">
                <h6 className="card-title mb-3">Recursos Adicionales</h6>
                <div className="d-flex justify-content-center flex-wrap gap-2">
                  <a href="https://supabase.com/docs" className="btn btn-outline-primary btn-sm" target="_blank" rel="noreferrer">
                    <i className="bi bi-book me-1"></i>Documentación Oficial
                  </a>
                  <a href="https://supabase.com/docs/guides/api" className="btn btn-outline-secondary btn-sm" target="_blank" rel="noreferrer">
                    <i className="bi bi-code-slash me-1"></i>API Reference
                  </a>
                  <a href="https://supabase.com/docs/guides/auth" className="btn btn-outline-success btn-sm" target="_blank" rel="noreferrer">
                    <i className="bi bi-shield-lock me-1"></i>Guía de Auth
                  </a>
                  <a href="https://supabase.com/docs/guides/realtime" className="btn btn-outline-warning btn-sm" target="_blank" rel="noreferrer">
                    <i className="bi bi-lightning me-1"></i>Realtime Guide
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Guiasql;

