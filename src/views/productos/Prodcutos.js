// src/components/Productos.jsx
import { useState, useEffect, useRef } from "react";
import { supabase } from "../../supabaseClient";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { InputNumber } from "primereact/inputnumber";
import { Dropdown } from "primereact/dropdown";
import { FileUpload } from "primereact/fileupload";
import { Toast } from "primereact/toast";
import { confirmDialog, ConfirmDialog } from "primereact/confirmdialog";
import { classNames } from "primereact/utils";

const SUPABASE_URL = "https://ctkmstznoyaxsszowzch.supabase.co";

const Productos = () => {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [subcategorias, setSubcategorias] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [estatus, setEstatus] = useState([]);
  const [productoDialog, setProductoDialog] = useState(false);
  const [productoActual, setProductoActual] = useState({
    nombre: "",
    tipo: "",
    estrellas: "",
    precio: 0,
    preciofull: 0,
    stock: 0,
    imagen: null,
    idcategoria: null,
    idsubcategoria: null,
    idmarca: null,
    idestatus: null,
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const toast = useRef(null);
  const fileUploadRef = useRef(null);

  // 🔹 Cargar todos los datos
  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, subRes, marRes, estRes] = await Promise.all([
        supabase
          .from("productos")
          .select(`
            id, nombre, tipo, estrellas, precio, preciofull, stock, imagen,
            idcategoria (id, nombre),
            idsubcategoria (id, nombre),
            idmarca (id, nombre),
            idestatus (id, nombre)
          `)
          .order("id", { ascending: false }),
        supabase.from("categorias").select("id, nombre").eq("idestatus", 1).order("nombre"),
        supabase.from("subcategorias").select("id, nombre, idcategoria").eq("idestatus", 1).order("nombre"),
        supabase.from("marcas").select("id, nombre").eq("idestatus", 1).order("nombre"),
        supabase.from("estatus").select("id, nombre").order("id"),
      ]);

      if (prodRes.error) throw prodRes.error;
      if (catRes.error) throw catRes.error;
      if (subRes.error) throw subRes.error;
      if (marRes.error) throw marRes.error;
      if (estRes.error) throw estRes.error;

      setProductos(prodRes.data || []);
      setCategorias(catRes.data || []);
      setSubcategorias(subRes.data || []);
      setMarcas(marRes.data || []);
      setEstatus(estRes.data || []);
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudieron cargar los datos.", life: 3000 });
    } finally {
      setLoading(false);
    }
  };

  // ➕ Nueva producto
  const abrirNuevo = () => {
    setProductoActual({
      nombre: "",
      tipo: "",
      estrellas: 1,
      precio: 0,
      preciofull: 0,
      stock: 0,
      imagen: null,
      idcategoria: null,
      idsubcategoria: null,
      idmarca: null,
      idestatus: null,
    });
    setSubmitted(false);
    setProductoDialog(true);
  };

  // ✏️ Editar
const editarProducto = (prod) => {
  setProductoActual({
    ...prod,
    // Asegurar que estrellas sea número (por si viene como string)
    estrellas: typeof prod.estrellas === 'string' 
      ? parseInt(prod.estrellas, 10) || 1 
      : prod.estrellas || 1,
    // Relaciones
    idcategoria: prod.idcategoria?.id ?? null,
    idsubcategoria: prod.idsubcategoria?.id ?? null,
    idmarca: prod.idmarca?.id ?? null,
    idestatus: prod.idestatus?.id ?? null,
  });
  setSubmitted(false);
  setProductoDialog(true);
};

  // 🖼️ Subir imagen
  const onUpload = async (event) => {
    const file = event.files[0];
    if (!file) return;

    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;
    // ❌ NO: const filePath = `productos/${fileName}`;

    const { error } = await supabase.storage
      .from("productos")
      .upload(fileName, file); // ✅ Solo fileName

    if (error) {
      console.error("Error al subir:", error); // 👈 Agrega esto para depurar
      toast.current?.show({ severity: "error", detail: "Error: " + error.message, life: 3000 });
      return;
    }

    setProductoActual((prev) => ({ ...prev, imagen: fileName }));
  };

  // 💾 Guardar
  const guardarProducto = async () => {
    setSubmitted(true);
    const {
      nombre,
      tipo,
      estrellas,
      precio,
      preciofull,
      stock,
      imagen,
      idcategoria,
      idsubcategoria,
      idmarca,
      idestatus,
    } = productoActual;

    if (!nombre?.trim() || !idcategoria || !idsubcategoria || !idmarca || !idestatus) {
      toast.current?.show({ severity: "warn", summary: "Advertencia", detail: "Complete todos los campos obligatorios.", life: 2000 });
      return;
    }

    setGlobalLoading(true);
    try {
      let error;
      if (productoActual.id) {
        // ✏️ Actualizar
        ({ error } = await supabase
          .from("productos")
          .update({
            nombre: nombre.trim(),
            tipo: tipo || null,
            estrellas,
            precio,
            preciofull,
            stock,
            imagen,
            idcategoria,
            idsubcategoria,
            idmarca,
            idestatus,
          })
          .eq("id", productoActual.id));
      } else {
        // ➕ Crear
        ({ error } = await supabase
          .from("productos")
          .insert([{
            nombre: nombre.trim(),
            tipo: tipo || null,
            estrellas,
            precio,
            preciofull,
            stock,
            imagen,
            idcategoria,
            idsubcategoria,
            idmarca,
            idestatus,
          }]));
      }

      if (error) throw error;

      toast.current?.show({
        severity: "success",
        summary: "Éxito",
        detail: `Producto ${productoActual.id ? "actualizado" : "creado"} correctamente.`,
        life: 2000,
      });

      setProductoDialog(false);
      cargarDatos();
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: err.message, life: 3000 });
    } finally {
      setGlobalLoading(false);
    }
  };

  // 🗑️ Eliminar
  const eliminarProducto = (prod) => {
    confirmDialog({
      message: `¿Eliminar el producto "${prod.nombre}"?`,
      header: "Confirmar eliminación",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Sí, eliminar",
      rejectLabel: "Cancelar",
      acceptClassName: "p-button-danger",
      accept: async () => {
        try {
          const { error } = await supabase.from("productos").delete().eq("id", prod.id);
          if (error) throw error;
          toast.current?.show({ severity: "success", summary: "Eliminado", detail: "Producto eliminado.", life: 2000 });
          cargarDatos();
        } catch (err) {
          toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudo eliminar.", life: 3000 });
        }
      },
    });
  };

  // 🖼️ Plantillas
  const imagenBodyTemplate = (rowData) => {
    const url = rowData.imagen
      ? `${SUPABASE_URL}/storage/v1/object/public/productos/${rowData.imagen}`
      : "https://placehold.co/40x40/CCCCCC/333333?text=IMG";
    return <img src={url} alt={rowData.nombre} className=" shadow-2" width={50} />;
  };

  const estatusBodyTemplate = (rowData) => rowData.idestatus?.nombre || "—";
  const accionesBodyTemplate = (rowData) => (
    <div className="flex gap-2">
      <Button icon="pi pi-pencil" className="p-button-warning p-button-sm" onClick={() => editarProducto(rowData)} />
      <Button icon="pi pi-trash" className="p-button-danger p-button-sm" onClick={() => eliminarProducto(rowData)} />
    </div>
  );

  // 📝 Diálogo footer
  const dialogFooter = (
    <>
      <Button label="Cancelar" icon="pi pi-times" className="p-button-text" onClick={() => setProductoDialog(false)} disabled={globalLoading} />
      <Button label="Guardar" icon="pi pi-check" className="p-button-success" onClick={guardarProducto} loading={globalLoading} />
    </>
  );

  // 🔁 Cargar al inicio
  useEffect(() => {
    cargarDatos();
  }, []);

  // 🔍 Subcategorías filtradas por categoría seleccionada
  const subcategoriasFiltradas = productoActual.idcategoria
    ? subcategorias.filter((sub) => sub.idcategoria === productoActual.idcategoria)
    : subcategorias;

  return (
    <div className="card">
      <Toast ref={toast} />
      <ConfirmDialog />

      {/* Fila 1: Título y botón "Nueva Marca" */}
      <div className="d-flex justify-content-end align-items-center py-3 px-3">

        <Button
          label="Nuevo Producto"
          icon="pi pi-plus"
          className="btn btn-outline-warning btn-sm"
          onClick={abrirNuevo}
        />
      </div>

      {/* Fila 2: Solo la barra de búsqueda (lupa + input) */}
      <div className="d-flex justify-content-between pb-3 px-3">
        <h4 className="mb-0">Productos</h4>
        <div className="d-flex align-items-center">
          <i className="pi pi-search text-muted me-2" style={{ fontSize: '1.1rem' }}></i>
          <InputText
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Buscar marca..."
            className="p-inputtext-sm w-full"
            style={{ padding: '0.5rem' }}
          />
        </div>
      </div>


      {/* Tabla */}
      <div className="card">
        <DataTable
          value={productos}
          loading={loading}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 25]}
          tableStyle={{ minWidth: "60rem" }}
          emptyMessage="No hay productos."
          globalFilter={globalFilter}
          globalFilterFields={[
            "nombre",
            "idcategoria.nombre",
            "idsubcategoria.nombre",
            "idmarca.nombre",
            "idestatus.nombre",
          ]}
        >
          <Column field="id" header="ID" style={{ width: "80px" }} />
          <Column header="Imagen" body={imagenBodyTemplate} style={{ width: "60px" }} />
          <Column field="nombre" header="Nombre" sortable />
          <Column field="precio" header="Precio" body={(r) => `$${r.precio}`} style={{ width: "120px" }} sortable />
          <Column field="preciofull" header="Precio Full" body={(r) => `$${r.preciofull}`} style={{ width: "120px" }} sortable />
          <Column field="idcategoria.nombre" header="Categoría" sortable />
          <Column field="idsubcategoria.nombre" header="Subcategoría" sortable />
          <Column field="idmarca.nombre" header="Marca" sortable />
          <Column field="idestatus.nombre" header="Estatus" body={estatusBodyTemplate} sortable />
          <Column header="Acciones" body={accionesBodyTemplate} style={{ width: "140px", textAlign: "center" }} />
        </DataTable>
      </div>

      {/* Diálogo */}
      <Dialog
        visible={productoDialog}
        style={{ width: "550px" }}
        header={productoActual.id ? "Editar Producto" : "Nuevo Producto"}
        modal
        className="p-fluid"
        footer={dialogFooter}
        onHide={() => setProductoDialog(false)}
      >
        <div className="field">
          <label className="font-bold text-danger">Nombre *</label>
          <InputText
            value={productoActual.nombre}
            onChange={(e) => setProductoActual({ ...productoActual, nombre: e.target.value })}
            className={classNames({ "p-invalid": submitted && !productoActual.nombre?.trim() })}
          />
          {submitted && !productoActual.nombre?.trim() && <small className="p-error">Nombre es obligatorio.</small>}
        </div>

        <div className="field">
          <label>Tipo</label>
          <InputText
            value={productoActual.tipo}
            onChange={(e) => setProductoActual({ ...productoActual, tipo: e.target.value })}
            placeholder="Ej: Físico"
          />
        </div>

        <div className="field">
          <label className="font-bold text-danger">Estrellas *</label>
          <InputNumber
            value={productoActual.estrellas}
            onValueChange={(e) => setProductoActual({ ...productoActual, estrellas: e.value })}
            min={1}
            max={5}
            showButtons
            placeholder="1-5"
          />
          {submitted && !productoActual.estrellas && <small className="p-error">Estrellas es obligatorio.</small>}
        </div>

        <div className="formgrid grid">
          <div className="field col-12 md:col-4">
            <label>Precio</label>
            <InputNumber
              value={productoActual.precio}
              onValueChange={(e) => setProductoActual({ ...productoActual, precio: e.value || 0 })}
              min={0}
              placeholder="0"
            />
          </div>
          <div className="field col-12 md:col-4">
            <label>Precio Full</label>
            <InputNumber
              value={productoActual.preciofull}
              onValueChange={(e) => setProductoActual({ ...productoActual, preciofull: e.value || 0 })}
              min={0}
              placeholder="0"
            />
          </div>
          <div className="field col-12 md:col-4">
            <label>Stock</label>
            <InputNumber
              value={productoActual.stock}
              onValueChange={(e) => setProductoActual({ ...productoActual, stock: e.value || 0 })}
              min={0}
              placeholder="0"
            />
          </div>
        </div>

        <div className="field">
          <label className="font-bold text-danger">Categoría *</label>
          <Dropdown
            value={productoActual.idcategoria}
            options={categorias}
            onChange={(e) => setProductoActual({
              ...productoActual,
              idcategoria: e.value,
              idsubcategoria: null // reset subcategoría al cambiar categoría
            })}
            optionLabel="nombre"
            optionValue="id"
            placeholder="Seleccione categoría"
            className={classNames({ "p-invalid": submitted && !productoActual.idcategoria })}
          />
          {submitted && !productoActual.idcategoria && <small className="p-error">Categoría es obligatoria.</small>}
        </div>

        <div className="field">
          <label className="font-bold text-danger">Subcategoría *</label>
          <Dropdown
            value={productoActual.idsubcategoria}
            options={subcategoriasFiltradas}
            onChange={(e) => setProductoActual({ ...productoActual, idsubcategoria: e.value })}
            optionLabel="nombre"
            optionValue="id"
            placeholder="Seleccione subcategoría"
            className={classNames({ "p-invalid": submitted && !productoActual.idsubcategoria })}
          />
          {submitted && !productoActual.idsubcategoria && <small className="p-error">Subcategoría es obligatoria.</small>}
        </div>

        <div className="field">
          <label className="font-bold text-danger">Marca *</label>
          <Dropdown
            value={productoActual.idmarca}
            options={marcas}
            onChange={(e) => setProductoActual({ ...productoActual, idmarca: e.value })}
            optionLabel="nombre"
            optionValue="id"
            placeholder="Seleccione marca"
            className={classNames({ "p-invalid": submitted && !productoActual.idmarca })}
          />
          {submitted && !productoActual.idmarca && <small className="p-error">Marca es obligatoria.</small>}
        </div>

        <div className="field">
          <label className="font-bold text-danger">Estatus *</label>
          <Dropdown
            value={productoActual.idestatus}
            options={estatus}
            onChange={(e) => setProductoActual({ ...productoActual, idestatus: e.value })}
            optionLabel="nombre"
            optionValue="id"
            placeholder="Seleccione estatus"
            className={classNames({ "p-invalid": submitted && !productoActual.idestatus })}
          />
          {submitted && !productoActual.idestatus && <small className="p-error">Estatus es obligatorio.</small>}
        </div>

        <div className="field">
          <label>Imagen</label>
          <FileUpload
            name="imagen"
            accept="image/png" // o "image/*"
            maxFileSize={5000000}
            chooseLabel="Seleccionar imagen"
            uploadLabel="Subir"
            cancelLabel="Cancelar"
            customUpload
            uploadHandler={onUpload} // ✅ ¡Así se usa la función!
            onClear={() => setProductoActual((prev) => ({ ...prev, imagen: null }))}
          />
          {productoActual.imagen && (
            <div className="mt-2">
              <img
                src={`${SUPABASE_URL}/storage/v1/object/public/productos/${productoActual.imagen}`}
                alt="Preview"
                style={{ width: "100px", height: "100px", objectFit: "contain" }}
              />
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
};

export default Productos;