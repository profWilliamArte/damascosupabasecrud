// src/components/Subcategorias.js
import { useState, useEffect, useRef } from "react";
import { supabase } from "../../supabaseClient"; // Ajusta ruta
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import { Toast } from "primereact/toast";
import { confirmDialog, ConfirmDialog } from "primereact/confirmdialog";
import { classNames } from "primereact/utils";

const Subcategorias = () => {
  const [subcategorias, setSubcategorias] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [subcategoriaDialog, setSubcategoriaDialog] = useState(false);
  const [subcategoriaActual, setSubcategoriaActual] = useState({
    id: null,
    nombre: "",
    idcategoria: null,
    idestatus: 1,
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [globalLoading, setGlobalLoading] = useState(false);
  const toast = useRef(null);
  const [globalFilter, setGlobalFilter] = useState('');

  // 🔹 Cargar subcategorías y categorías
  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [subRes, catRes] = await Promise.all([
        supabase
          .from("subcategorias")
          .select(`
            id, nombre, idestatus,
            idcategoria (id, nombre)
          `)
          .order("id", { ascending: false }),
        supabase
          .from("categorias")
          .select("id, nombre")
          .eq("idestatus", 1) // solo categorías activas
          .order("nombre"),
      ]);

      if (subRes.error) throw subRes.error;
      if (catRes.error) throw catRes.error;

      setSubcategorias(subRes.data || []);
      setCategorias(catRes.data || []);
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudieron cargar los datos.", life: 3000 });
    } finally {
      setLoading(false);
    }
  };

  // ➕ Nueva subcategoría
  const abrirNuevo = () => {
    setSubcategoriaActual({ nombre: "", idcategoria: null, idestatus: 1 });
    setSubmitted(false);
    setSubcategoriaDialog(true);
  };

  // ✏️ Editar
  const editarSubcategoria = (sub) => {
    setSubcategoriaActual({ ...sub });
    setSubmitted(false);
    setSubcategoriaDialog(true);
  };

  // 💾 Guardar
  const guardarSubcategoria = async () => {
    setSubmitted(true);
    const { nombre, idcategoria, idestatus } = subcategoriaActual;

    if (!nombre?.trim() || !idcategoria) {
      toast.current?.show({ severity: "warn", summary: "Advertencia", detail: "Complete todos los campos obligatorios.", life: 2000 });
      return;
    }

    setGlobalLoading(true);
    try {
      let error;
      if (subcategoriaActual.id) {
        // ✏️ Actualizar
        ({ error } = await supabase
          .from("subcategorias")
          .update({ nombre: nombre.trim(), idcategoria, idestatus })
          .eq("id", subcategoriaActual.id));
      } else {
        // ➕ Crear → ¡sin id!
        ({ error } = await supabase
          .from("subcategorias")
          .insert([{ nombre: nombre.trim(), idcategoria, idestatus }]));
      }

      if (error) throw error;

      toast.current?.show({
        severity: "success",
        summary: "Éxito",
        detail: `Subcategoría ${subcategoriaActual.id ? "actualizada" : "creada"} correctamente.`,
        life: 2000,
      });

      setSubcategoriaDialog(false);
      cargarDatos();
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: err.message, life: 3000 });
    } finally {
      setGlobalLoading(false);
    }
  };

  // 🗑️ Eliminar
  const eliminarSubcategoria = (sub) => {
    confirmDialog({
      message: `¿Eliminar la subcategoría "${sub.nombre}"?`,
      header: "Confirmar eliminación",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Sí, eliminar",
      rejectLabel: "Cancelar",
      acceptClassName: "p-button-danger",
      accept: async () => {
        try {
          const { error } = await supabase.from("subcategorias").delete().eq("id", sub.id);
          if (error) throw error;
          toast.current?.show({ severity: "success", summary: "Eliminado", detail: "Subcategoría eliminada.", life: 2000 });
          cargarDatos();
        } catch (err) {
          toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudo eliminar.", life: 3000 });
        }
      },
    });
  };

  // 🖼️ Columnas
  const categoriaBodyTemplate = (rowData) => rowData.idcategoria?.nombre || "—";
  const estatusBodyTemplate = (rowData) => (rowData.idestatus === 1 ? "Activo" : "Inactivo");
  const accionesBodyTemplate = (rowData) => (
    <div className="flex gap-2 justify-content-center">
      <Button icon="pi pi-pencil" className="p-button-warning p-button-sm" onClick={() => editarSubcategoria(rowData)} />
      <Button icon="pi pi-trash" className="p-button-danger p-button-sm" onClick={() => eliminarSubcategoria(rowData)} />
    </div>
  );

  // 📝 Diálogo footer
  const dialogFooter = (
    <>
      <Button label="Cancelar" icon="pi pi-times" className="p-button-text" onClick={() => setSubcategoriaDialog(false)} disabled={globalLoading} />
      <Button label="Guardar" icon="pi pi-check" className="p-button-success" onClick={guardarSubcategoria} loading={globalLoading} />
    </>
  );

  // 🔄 Cargar al inicio
  useEffect(() => {
    cargarDatos();
  }, []);

  return (
    <div className='card container'>
      {/* ✅ Componentes obligatorios de PrimeReact */}
      <Toast ref={toast} />
      <ConfirmDialog />
      {/* Fila 1: Título y botón "Nueva Marca" */}
      <div className="d-flex justify-content-end align-items-center py-3 px-3">
      
        <Button
          label="Nueva Subcategoria"
          icon="pi pi-plus"
          className="btn btn-outline-warning btn-sm"
          onClick={abrirNuevo}
        />
      </div>

      {/* Fila 2: Solo la barra de búsqueda (lupa + input) */}
      <div className="d-flex justify-content-between pb-3 px-3">
          <h4 className="mb-0">Subcategorías</h4>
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
      <div className="card ">
        <DataTable
          value={subcategorias}
          loading={loading}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 25]}
          tableStyle={{ minWidth: '40rem' }}
          emptyMessage="No hay subcategorías."
          globalFilter={globalFilter}
          globalFilterFields={['nombre','idcategoria.nombre']}
        >
          <Column field="id" header="ID" style={{ width: '80px' }} />
          <Column field="nombre" header="Nombre" sortable />
          <Column field="idcategoria.nombre" header="Categoría" body={categoriaBodyTemplate} sortable />
          <Column field="idestatus" header="Estatus" body={estatusBodyTemplate} style={{ width: '120px' }} />
          <Column header="Acciones" body={accionesBodyTemplate} style={{ width: '140px', textAlign: 'center' }} />
        </DataTable>
      </div>

      {/* Diálogo */}
      <Dialog
        visible={subcategoriaDialog}
        style={{ width: '450px' }}
        header={subcategoriaActual.id ? "Editar Subcategoría" : "Nueva Subcategoría"}
        modal
        className="p-fluid"
        footer={dialogFooter}
        onHide={() => setSubcategoriaDialog(false)}
      >
        <div className="field">
          <label className="font-bold text-danger">Nombre *</label>
          <InputText
            value={subcategoriaActual.nombre}
            onChange={(e) => setSubcategoriaActual({ ...subcategoriaActual, nombre: e.target.value })}
            className={classNames({ 'p-invalid': submitted && !subcategoriaActual.nombre?.trim() })}
          />
          {submitted && !subcategoriaActual.nombre?.trim() && <small className="p-error">Nombre es obligatorio.</small>}
        </div>

        <div className="field">
          <label className="font-bold text-danger">Categoría *</label>
          <Dropdown
            value={subcategoriaActual.idcategoria}
            options={categorias}
            onChange={(e) => setSubcategoriaActual({ ...subcategoriaActual, idcategoria: e.value })}
            optionLabel="nombre"
            optionValue="id"
            placeholder="Seleccione categoría"
            className={classNames({ 'p-invalid': submitted && !subcategoriaActual.idcategoria })}
            showClear={false}
          />
          {submitted && !subcategoriaActual.idcategoria && <small className="p-error">Categoría es obligatoria.</small>}
        </div>

        <div className="field">
          <label>Estatus</label>
          <div className="flex align-items-center">
            <div className="flex align-items-center mr-4">
              <label className="mr-2">Activo</label>
              <input
                type="radio"
                name="estatus"
                value={1}
                checked={subcategoriaActual.idestatus === 1}
                onChange={(e) => setSubcategoriaActual({ ...subcategoriaActual, idestatus: Number(e.target.value) })}
              />
            </div>
            <div className="flex align-items-center">
              <label className="mr-2">Inactivo</label>
              <input
                type="radio"
                name="estatus"
                value={2}
                checked={subcategoriaActual.idestatus === 2}
                onChange={(e) => setSubcategoriaActual({ ...subcategoriaActual, idestatus: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default Subcategorias;