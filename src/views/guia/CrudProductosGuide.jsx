import React, { useState, useEffect } from 'react';

import './SupabaseGuide.css';

const CrudProductosGuide = () => {
  const [activeSection, setActiveSection] = useState('leer');
  const [showCopied, setShowCopied] = useState('');
  const [codeExamples, setCodeExamples] = useState({});

  useEffect(() => {
    const examples = {
      // 📖 SECCIÓN: LEER PRODUCTOS
      leerBasico: `// 1. LEER TODOS LOS PRODUCTOS
const { data: productos, error } = await supabase
  .from('productos')
  .select('*')
  .order('id', { ascending: false });

if (error) {
  console.error('Error al cargar productos:', error);
  return [];
}

// Los datos vienen en formato array
console.log(productos); // [{id: 1, nombre: 'Producto A', ...}, ...]
return productos;`,

      leerConFiltros: `// 2. LEER CON FILTROS AVANZADOS
const { data: productos, error } = await supabase
  .from('productos')
  .select(\`
    id,
    nombre,
    precio,
    stock,
    imagen,
    categorias (id, nombre),
    marcas (id, nombre),
    estatus (id, nombre)
  \`)
  .eq('idestatus', 1)          // Solo productos activos
  .gt('stock', 0)             // Con stock disponible
  .gte('precio', 100)         // Precio mayor o igual a 100
  .lte('precio', 1000)        // Precio menor o igual a 1000
  .ilike('nombre', '%zapato%') // Búsqueda case-insensitive
  .order('precio', { ascending: true })
  .range(0, 9);               // Paginación: primeros 10

// También puedes usar .in() para múltiples valores
// .in('idcategoria', [1, 2, 3])`,

      leerUno: `// 3. LEER UN SOLO PRODUCTO POR ID
const { data: producto, error } = await supabase
  .from('productos')
  .select(\`
    *,
    categorias (nombre),
    marcas (nombre),
    subcategorias (nombre)
  \`)
  .eq('id', productoId)
  .single();  // IMPORTANTE: .single() espera exactamente 1 resultado

if (error) {
  if (error.code === 'PGRST116') {
    console.log('Producto no encontrado');
  }
  return null;
}

return producto;`,

      // ➕ SECCIÓN: CREAR PRODUCTOS
      crearBasico: `// 1. CREAR UN NUEVO PRODUCTO
const nuevoProducto = {
  nombre: 'Zapatos deportivos',
  precio: 8500,
  preciofull: 9500,
  stock: 50,
  estrellas: 4,
  tipo: 'físico',
  idcategoria: 1,
  idsubcategoria: 3,
  idmarca: 5,
  idestatus: 1
};

const { data, error } = await supabase
  .from('productos')
  .insert([nuevoProducto])  // Siempre pasar array
  .select();  // Retorna el registro creado con su ID

if (error) {
  console.error('Error al crear:', error);
  
  // Errores comunes:
  // 23505: Violación de unicidad (ej: nombre duplicado)
  // 23503: Violación de clave foránea (ID no existe)
  return null;
}

// data contiene el producto creado con su ID generado
console.log('Producto creado:', data[0]);
return data[0];`,

      crearMultiple: `// 2. CREAR MÚLTIPLES PRODUCTOS
const nuevosProductos = [
  {
    nombre: 'Producto A',
    precio: 1000,
    stock: 10,
    idcategoria: 1,
    idmarca: 1,
    idestatus: 1
  },
  {
    nombre: 'Producto B',
    precio: 2000,
    stock: 20,
    idcategoria: 2,
    idmarca: 2,
    idestatus: 1
  }
];

const { data, error } = await supabase
  .from('productos')
  .insert(nuevosProductos)
  .select();

if (error) {
  console.error('Error al crear productos:', error);
  return [];
}

return data;  // Array de productos creados`,

      // ✏️ SECCIÓN: ACTUALIZAR PRODUCTOS
      actualizarBasico: `// 1. ACTUALIZAR UN PRODUCTO
const { data, error } = await supabase
  .from('productos')
  .update({
    nombre: 'Zapatos deportivos Pro',
    precio: 9000,
    stock: stockActual - 1,  // Reducir stock
    updated_at: new Date().toISOString()
  })
  .eq('id', productoId)      // WHERE id = productoId
  .select();                 // Retorna el registro actualizado

if (error) {
  console.error('Error al actualizar:', error);
  return null;
}

// Verificar si se actualizó algo
if (data && data.length > 0) {
  console.log('Producto actualizado:', data[0]);
  return data[0];
} else {
  console.log('No se encontró el producto');
  return null;
}`,

      actualizarMultiple: `// 2. ACTUALIZAR MÚLTIPLES REGISTROS
const { data, error } = await supabase
  .from('productos')
  .update({
    idestatus: 2,  // Cambiar a inactivo
    updated_at: new Date().toISOString()
  })
  .in('id', [1, 2, 3, 4, 5])  // Actualizar productos con IDs 1-5
  .select();

// También puedes usar otros filtros:
// .gt('stock', 100)  // Productos con stock > 100
// .lt('precio', 5000) // Productos con precio < 5000`,

      incrementarStock: `// 3. INCREMENTAR/DECREMENTAR VALORES
const { error } = await supabase.rpc('incrementar_stock', {
  producto_id: productoId,
  cantidad: 10
});

// O usando una consulta directa:
const { error } = await supabase
  .from('productos')
  .update({
    stock: supabase.raw('stock + 10')
  })
  .eq('id', productoId);`,

      // 🗑️ SECCIÓN: ELIMINAR PRODUCTOS
      eliminarBasico: `// 1. ELIMINAR UN PRODUCTO
const { error } = await supabase
  .from('productos')
  .delete()
  .eq('id', productoId);

if (error) {
  console.error('Error al eliminar:', error);
  return false;
}

console.log('Producto eliminado correctamente');
return true;`,

      eliminarMultiple: `// 2. ELIMINAR MÚLTIPLES PRODUCTOS
const { error } = await supabase
  .from('productos')
  .delete()
  .in('id', [1, 2, 3])  // Eliminar productos con IDs 1, 2 y 3
  // .lt('stock', 0)     // Eliminar productos sin stock
  // .eq('idestatus', 0) // Eliminar productos inactivos
;

if (error) {
  console.error('Error al eliminar:', error.message);
  
  // Posibles errores:
  // 23503: No se puede eliminar porque tiene registros relacionados
  //        (ej: en items_pedido o items_carrito)
  return false;
}

return true;`,

      eliminarSeguro: `// 3. ELIMINACIÓN SEGURA CON VERIFICACIÓN
const eliminarProducto = async (productoId, usuarioId) => {
  try {
    // 1. Verificar permisos del usuario
    const { data: usuario, error: userError } = await supabase
      .from('usuarios')
      .select('rol')
      .eq('id', usuarioId)
      .single();
    
    if (userError || usuario.rol !== 'admin') {
      throw new Error('No tiene permisos para eliminar');
    }
    
    // 2. Verificar si el producto existe
    const { data: producto, error: prodError } = await supabase
      .from('productos')
      .select('id, nombre')
      .eq('id', productoId)
      .single();
    
    if (prodError) {
      throw new Error('Producto no encontrado');
    }
    
    // 3. Verificar si tiene relaciones (pedidos, carritos)
    const { data: relaciones, error: relError } = await supabase
      .from('items_pedido')
      .select('id')
      .eq('producto_id', productoId)
      .limit(1);
    
    if (relaciones && relaciones.length > 0) {
      throw new Error('No se puede eliminar, el producto tiene pedidos asociados');
    }
    
    // 4. Eliminar el producto
    const { error: deleteError } = await supabase
      .from('productos')
      .delete()
      .eq('id', productoId);
    
    if (deleteError) throw deleteError;
    
    // 5. Registrar la acción (opcional)
    await supabase
      .from('logs_eliminaciones')
      .insert([{
        usuario_id: usuarioId,
        producto_id: productoId,
        nombre_producto: producto.nombre,
        fecha: new Date().toISOString()
      }]);
    
    return { success: true, message: 'Producto eliminado correctamente' };
    
  } catch (error) {
    return { success: false, message: error.message };
  }
};`,

      // 🖼️ SECCIÓN: SUBIR IMAGEN
      uploadImagen: `// 1. SUBIR IMAGEN A SUPABASE STORAGE
const uploadImage = async (file) => {
  if (!file) return null;
  
  // Validar tipo de archivo
  const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    throw new Error('Solo se permiten imágenes JPG, PNG o WebP');
  }
  
  // Validar tamaño (máx 5MB)
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('La imagen no debe superar los 5MB');
  }
  
  // Generar nombre único
  const fileExt = file.name.split('.').pop();
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 8);
  const fileName = \`producto_\${timestamp}_\${randomStr}.\${fileExt}\`;
  
  // Subir al bucket 'productos'
  const { data, error } = await supabase.storage
    .from('productos')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false  // No sobreescribir si existe
    });
  
  if (error) {
    console.error('Error al subir imagen:', error);
    throw new Error(\`Error al subir imagen: \${error.message}\`);
  }
  
  // Retornar solo el nombre del archivo
  return fileName;
};`,

      obtenerUrlImagen: `// 2. OBTENER URL DE LA IMAGEN
const getImageUrl = (fileName) => {
  if (!fileName) return null;
  
  // URL pública de Supabase Storage
  const SUPABASE_URL = 'https://tuproyecto.supabase.co';
  return \`\${SUPABASE_URL}/storage/v1/object/public/productos/\${fileName}\`;
};

// Uso en componente React:
<img 
  src={getImageUrl(producto.imagen) || '/imagen-default.jpg'}
  alt={producto.nombre}
  className="img-thumbnail"
  style={{ width: '100px', height: '100px', objectFit: 'cover' }}
/>`,

      eliminarImagen: `// 3. ELIMINAR IMAGEN ANTIGUA AL ACTUALIZAR
const deleteOldImage = async (fileName) => {
  if (!fileName) return;
  
  try {
    const { error } = await supabase.storage
      .from('productos')
      .remove([fileName]);
    
    if (error) {
      console.warn('No se pudo eliminar imagen antigua:', error);
    }
  } catch (err) {
    console.warn('Error al eliminar imagen:', err);
  }
};

// Ejemplo en actualización:
const actualizarProductoConImagen = async (productoId, nuevosDatos, imagenNueva) => {
  // 1. Obtener producto actual
  const { data: productoActual } = await supabase
    .from('productos')
    .select('imagen')
    .eq('id', productoId)
    .single();
  
  // 2. Subir nueva imagen si existe
  let nuevaImagen = productoActual.imagen;
  if (imagenNueva) {
    // Eliminar imagen anterior si existe
    if (productoActual.imagen) {
      await deleteOldImage(productoActual.imagen);
    }
    // Subir nueva imagen
    nuevaImagen = await uploadImage(imagenNueva);
  }
  
  // 3. Actualizar producto
  const { data, error } = await supabase
    .from('productos')
    .update({
      ...nuevosDatos,
      imagen: nuevaImagen
    })
    .eq('id', productoId)
    .select();
  
  return { data, error };
};`,

      // 🔄 SECCIÓN: EJEMPLO COMPLETO REACT
      componenteCompleto: `// 📦 COMPONENTE REACT COMPLETO - ProductosCRUD.jsx
import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const ProductosCRUD = () => {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
    precio: 0,
    stock: 0,
    idcategoria: '',
    idmarca: '',
    imagen: null
  });

  // 🔹 LEER: Cargar productos
  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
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
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setProductos(data || []);
    } catch (error) {
      console.error('Error al cargar productos:', error);
    } finally {
      setLoading(false);
    }
  };

  // ➕ CREAR: Nuevo producto
  const crearProducto = async (e) => {
    e.preventDefault();
    
    try {
      let imagenNombre = null;
      
      // Subir imagen si existe
      if (formData.imagen) {
        imagenNombre = await uploadImage(formData.imagen);
      }
      
      const { data, error } = await supabase
        .from('productos')
        .insert([{
          ...formData,
          imagen: imagenNombre,
          idestatus: 1,
          created_at: new Date().toISOString()
        }])
        .select();
      
      if (error) throw error;
      
      // Actualizar lista
      setProductos([data[0], ...productos]);
      
      // Limpiar formulario
      setFormData({
        nombre: '',
        precio: 0,
        stock: 0,
        idcategoria: '',
        idmarca: '',
        imagen: null
      });
      
      alert('Producto creado exitosamente!');
      
    } catch (error) {
      console.error('Error al crear producto:', error);
      alert(\`Error: \${error.message}\`);
    }
  };

  // ✏️ ACTUALIZAR
  const actualizarProducto = async (id, nuevosDatos) => {
    try {
      const { error } = await supabase
        .from('productos')
        .update(nuevosDatos)
        .eq('id', id);
      
      if (error) throw error;
      
      // Actualizar estado local
      setProductos(productos.map(p => 
        p.id === id ? { ...p, ...nuevosDatos } : p
      ));
      
      alert('Producto actualizado!');
    } catch (error) {
      console.error('Error al actualizar:', error);
    }
  };

  // 🗑️ ELIMINAR
  const eliminarProducto = async (id) => {
    if (!confirm('¿Seguro que deseas eliminar este producto?')) return;
    
    try {
      const { error } = await supabase
        .from('productos')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      // Actualizar estado local
      setProductos(productos.filter(p => p.id !== id));
      alert('Producto eliminado!');
    } catch (error) {
      console.error('Error al eliminar:', error);
      alert('No se pudo eliminar, tiene registros relacionados.');
    }
  };

  // 🖼️ Subir imagen
  const uploadImage = async (file) => {
    const fileExt = file.name.split('.').pop();
    const fileName = \`\${Date.now()}.\${fileExt}\`;
    
    const { error } = await supabase.storage
      .from('productos')
      .upload(fileName, file);
    
    if (error) throw error;
    return fileName;
  };

  return (
    <div className="container mt-4">
      <h2>Gestión de Productos</h2>
      
      {/* Formulario */}
      <form onSubmit={crearProducto} className="mb-4">
        <input
          type="text"
          placeholder="Nombre"
          value={formData.nombre}
          onChange={(e) => setFormData({...formData, nombre: e.target.value})}
          required
        />
        {/* ... más campos */}
        <button type="submit">Crear Producto</button>
      </form>
      
      {/* Lista */}
      {loading ? (
        <p>Cargando productos...</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map(producto => (
              <tr key={producto.id}>
                <td>{producto.nombre}</td>
                <td>{producto.precio}</td>
                <td>{producto.stock}</td>
                <td>
                  <button onClick={() => actualizarProducto(producto.id, {stock: producto.stock - 1})}>
                    Vender
                  </button>
                  <button onClick={() => eliminarProducto(producto.id)} className="btn-danger">
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ProductosCRUD;`
    };
    
    setCodeExamples(examples);
  }, []);

  const copyToClipboard = (code, key) => {
    navigator.clipboard.writeText(code);
    setShowCopied(key);
    setTimeout(() => setShowCopied(''), 2000);
  };

  const sections = [
    { id: 'leer', title: '📖 Leer Productos', icon: 'bi-book' },
    { id: 'crear', title: '➕ Crear Productos', icon: 'bi-plus-circle' },
    { id: 'actualizar', title: '✏️ Actualizar Productos', icon: 'bi-pencil' },
    { id: 'eliminar', title: '🗑️ Eliminar Productos', icon: 'bi-trash' },
    { id: 'imagen', title: '🖼️ Subir Imágenes', icon: 'bi-image' },
    { id: 'completo', title: '📦 Ejemplo Completo', icon: 'bi-code-slash' }
  ];

  return (
    <div className="container-fluid py-4">
      <header className="mb-5 text-center">
        <h1 className="display-5 fw-bold text-primary">
          <i className="bi bi-box-seam me-3"></i>
          Guía Completa: CRUD de Productos con Supabase
        </h1>
        <p className="lead text-muted">
          Aprende a implementar todas las operaciones CRUD para tu tabla de productos
        </p>
      </header>

      <div className="row">
        {/* Navegación */}
        <div className="col-lg-3 mb-4">
          <div className="card shadow-sm sticky-top" style={{ top: '20px' }}>
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0">
                <i className="bi bi-list-ol me-2"></i>
                Operaciones CRUD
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

          {/* Tips Box */}
          <div className="card shadow-sm mt-4">
            <div className="card-body">
              <h6 className="card-title">
                <i className="bi bi-lightbulb me-2"></i>
                Tips Importantes
              </h6>
              <ul className="small">
                <li>Siempre maneja errores con try/catch</li>
                <li>Usa .select() después de .insert() y .update()</li>
                <li>Implementa paginación con .range()</li>
                <li>Valida datos antes de enviar</li>
                <li>Usa RLS para seguridad</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Contenido Principal */}
        <div className="col-lg-9">
          <div className="card shadow">
            <div className="card-body p-4">
              
              {/* SECCIÓN: LEER PRODUCTOS */}
              {activeSection === 'leer' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-book me-2"></i>
                    📖 Leer Productos (SELECT)
                  </h2>
                  
                  <div className="alert alert-info">
                    <h5 className="alert-heading">
                      <i className="bi bi-info-circle me-2"></i>
                      Tipos de Consultas SELECT
                    </h5>
                    <ul className="mb-0">
                      <li><strong>Básico:</strong> Obtener todos los registros</li>
                      <li><strong>Con filtros:</strong> Filtrar por condiciones específicas</li>
                      <li><strong>Con relaciones:</strong> Incluir datos de tablas relacionadas</li>
                      <li><strong>Paginado:</strong> Controlar cantidad de resultados</li>
                    </ul>
                  </div>

                  <div className="mb-4">
                    <h5>1. Consulta Básica</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Obtener todos los productos</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.leerBasico, 'leerBasico')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'leerBasico' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.leerBasico}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>2. Consulta con Filtros Avanzados</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Productos activos con stock y rango de precios</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.leerConFiltros, 'leerConFiltros')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'leerConFiltros' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.leerConFiltros}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>3. Obtener un Solo Producto</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Detalle de producto por ID</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.leerUno, 'leerUno')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'leerUno' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.leerUno}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-warning">
                    <h5 className="alert-heading">
                      <i className="bi bi-exclamation-triangle me-2"></i>
                      Errores Comunes al Leer
                    </h5>
                    <ul className="mb-0">
                      <li><strong>PGRST116:</strong> No se encontró el registro al usar .single()</li>
                      <li><strong>Network Error:</strong> Problemas de conexión</li>
                      <li><strong>Timeout:</strong> Consultas muy pesadas sin límites</li>
                      <li>Siempre usa .catch() o try/catch para manejar errores</li>
                    </ul>
                  </div>
                </div>
              )}

              {/* SECCIÓN: CREAR PRODUCTOS */}
              {activeSection === 'crear' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-plus-circle me-2"></i>
                    ➕ Crear Productos (INSERT)
                  </h2>
                  
                  <div className="alert alert-success">
                    <h5 className="alert-heading">
                      <i className="bi bi-check-circle me-2"></i>
                      Buenas Prácticas para INSERT
                    </h5>
                    <ul className="mb-0">
                      <li>Validar datos antes de enviar</li>
                      <li>Usar .insert([objeto]) - siempre array</li>
                      <li>Agregar .select() para obtener el registro creado</li>
                      <li>Manejar errores de unicidad y claves foráneas</li>
                    </ul>
                  </div>

                  <div className="mb-4">
                    <h5>1. Crear un Producto</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo básico con validación de errores</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.crearBasico, 'crearBasico')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'crearBasico' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.crearBasico}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>2. Crear Múltiples Productos</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Insertar batch de productos</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.crearMultiple, 'crearMultiple')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'crearMultiple' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.crearMultiple}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="alert alert-danger">
                    <h5 className="alert-heading">
                      <i className="bi bi-bug me-2"></i>
                      Errores Comunes al Crear
                    </h5>
                    <table className="table table-sm mb-0">
                      <thead>
                        <tr>
                          <th>Código</th>
                          <th>Descripción</th>
                          <th>Solución</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td><code>23505</code></td>
                          <td>Violación de unicidad</td>
                          <td>Verificar si el nombre/email ya existe</td>
                        </tr>
                        <tr>
                          <td><code>23503</code></td>
                          <td>Clave foránea no existe</td>
                          <td>Verificar IDs de categoría/marca</td>
                        </tr>
                        <tr>
                          <td><code>23514</code></td>
                          <td>Check violation</td>
                          <td>Validar rangos (ej: precio positivo)</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SECCIÓN: ACTUALIZAR PRODUCTOS */}
              {activeSection === 'actualizar' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-pencil me-2"></i>
                    ✏️ Actualizar Productos (UPDATE)
                  </h2>
                  
                  <div className="mb-4">
                    <h5>1. Actualización Básica</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Actualizar nombre y precio</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.actualizarBasico, 'actualizarBasico')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'actualizarBasico' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.actualizarBasico}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>2. Actualizar Múltiples Registros</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Cambiar estado de varios productos</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.actualizarMultiple, 'actualizarMultiple')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'actualizarMultiple' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.actualizarMultiple}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>3. Incrementar/Decrementar Valores</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Reducir stock al vender</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.incrementarStock, 'incrementarStock')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'incrementarStock' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.incrementarStock}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECCIÓN: ELIMINAR PRODUCTOS */}
              {activeSection === 'eliminar' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-trash me-2"></i>
                    🗑️ Eliminar Productos (DELETE)
                  </h2>
                  
                  <div className="alert alert-danger">
                    <h5 className="alert-heading">
                      <i className="bi bi-exclamation-triangle me-2"></i>
                      ¡PRECAUCIÓN!
                    </h5>
                    <p className="mb-0">
                      La eliminación es permanente. Considera usar "soft delete" 
                      (cambiar estado a inactivo) en lugar de eliminar físicamente.
                    </p>
                  </div>

                  <div className="mb-4">
                    <h5>1. Eliminación Básica</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Eliminar producto por ID</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.eliminarBasico, 'eliminarBasico')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'eliminarBasico' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.eliminarBasico}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>2. Eliminar Múltiples Productos</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo: Eliminar por lista de IDs</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.eliminarMultiple, 'eliminarMultiple')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'eliminarMultiple' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.eliminarMultiple}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>3. Eliminación Segura con Verificaciones</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Ejemplo completo con permisos y validaciones</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.eliminarSeguro, 'eliminarSeguro')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'eliminarSeguro' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                          <code>{codeExamples.eliminarSeguro}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECCIÓN: SUBIR IMÁGENES */}
              {activeSection === 'imagen' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-image me-2"></i>
                    🖼️ Subir Imágenes a Supabase Storage
                  </h2>
                  
                  <div className="alert alert-info">
                    <h5 className="alert-heading">
                      <i className="bi bi-cloud-arrow-up me-2"></i>
                      Flujo de Trabajo para Imágenes
                    </h5>
                    <ol className="mb-0">
                      <li>Validar archivo (tipo, tamaño)</li>
                      <li>Generar nombre único</li>
                      <li>Subir a Supabase Storage</li>
                      <li>Guardar solo el nombre en la BD</li>
                      <li>Construir URL para mostrar</li>
                    </ol>
                  </div>

                  <div className="mb-4">
                    <h5>1. Subir Imagen</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Función completa con validaciones</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.uploadImagen, 'uploadImagen')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'uploadImagen' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.uploadImagen}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>2. Obtener y Mostrar Imagen</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Cómo construir la URL y mostrar en React</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.obtenerUrlImagen, 'obtenerUrlImagen')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'obtenerUrlImagen' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.obtenerUrlImagen}</code>
                        </pre>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h5>3. Manejo de Imágenes al Actualizar</h5>
                    <div className="card">
                      <div className="card-header bg-black d-flex justify-content-between align-items-center">
                        <small className="text-muted">Eliminar imagen anterior al actualizar</small>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => copyToClipboard(codeExamples.eliminarImagen, 'eliminarImagen')}
                        >
                          <i className="bi bi-copy me-1"></i>
                          {showCopied === 'eliminarImagen' ? '¡Copiado!' : 'Copiar'}
                        </button>
                      </div>
                      <div className="card-body">
                        <pre className="bg-dark text-light p-3 rounded">
                          <code>{codeExamples.eliminarImagen}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SECCIÓN: EJEMPLO COMPLETO */}
              {activeSection === 'completo' && (
                <div>
                  <h2 className="mb-4 text-primary">
                    <i className="bi bi-code-slash me-2"></i>
                    📦 Componente React Completo
                  </h2>
                  
                  <div className="alert alert-success">
                    <h5 className="alert-heading">
                      <i className="bi bi-rocket me-2"></i>
                      Implementación Lista para Usar
                    </h5>
                    <p className="mb-0">
                      Este componente incluye todas las operaciones CRUD en un solo archivo.
                      Solo necesitas configurar tu conexión a Supabase.
                    </p>
                  </div>

                  <div className="card">
                    <div className="card-header bg-black d-flex justify-content-between align-items-center">
                      <h5 className="mb-0">ProductosCRUD.jsx - Componente Completo</h5>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => copyToClipboard(codeExamples.componenteCompleto, 'componenteCompleto')}
                      >
                        <i className="bi bi-copy me-1"></i>
                        {showCopied === 'componenteCompleto' ? '¡Copiado!' : 'Copiar'}
                      </button>
                    </div>
                    <div className="card-body">
                      <pre className="bg-dark text-light p-3 rounded" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                        <code>{codeExamples.componenteCompleto}</code>
                      </pre>
                    </div>
                    <div className="card-footer bg-black">
                      <h6>Características Incluidas:</h6>
                      <div className="row">
                        <div className="col-md-6">
                          <ul>
                            <li>✅ Carga inicial de productos</li>
                            <li>✅ Crear nuevos productos</li>
                            <li>✅ Actualizar productos existentes</li>
                          </ul>
                        </div>
                        <div className="col-md-6">
                          <ul>
                            <li>✅ Eliminar productos con confirmación</li>
                            <li>✅ Subida de imágenes</li>
                            <li>✅ Manejo de errores</li>
                            <li>✅ Estado local optimizado</li>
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

export default CrudProductosGuide;