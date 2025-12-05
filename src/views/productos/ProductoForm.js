// src/components/ProductoForm.jsx
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../supabaseClient"; // Ajusta la ruta
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { InputNumber } from "primereact/inputnumber";
import { Dropdown } from "primereact/dropdown";
import { FileUpload } from "primereact/fileupload";
import { Toast } from "primereact/toast";
import { classNames } from "primereact/utils";

const ProductoForm = () => {
  const [producto, setProducto] = useState({
    nombre: "",
    tipo: "",
    estrellas: "",
    precio: 0,
    preciofull: 0,
    stock: 0,
    idcategoria: null,
    idsubcategoria: null,
    idmarca: null,
    idestatus: null,
  });

  const [categorias, setCategorias] = useState([]);
  const [subcategorias, setSubcategorias] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [estatus, setEstatus] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useRef(null);
  const fileUploadRef = useRef(null);
  const navigate = useNavigate();
  const { id } = useParams(); // Para futura edición

  // 🚫 Este formulario es SOLO para CREAR por ahora (ignoramos `id`)
  const isEditMode = false;

  // 🔹 Cargar listas de selección
  const cargarOpciones = async () => {
    setLoading(true);
    try {
      const [catRes, subRes, marRes, estRes] = await Promise.all([
        supabase.from("categorias").select("id, nombre").eq("idestatus", 1),
        supabase.from("subcategorias").select("id, nombre, idcategoria").eq("idestatus", 1),
        supabase.from("marcas").select("id, nombre").eq("idestatus", 1),
        supabase.from("estatus").select("id, nombre"),
      ]);

      if (catRes.error) throw catRes.error;
      if (subRes.error) throw subRes.error;
      if (marRes.error) throw marRes.error;
      if (estRes.error) throw estRes.error;

      setCategorias(catRes.data || []);
      setSubcategorias(subRes.data || []);
      setMarcas(marRes.data || []);
      setEstatus(estRes.data || []);
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudieron cargar las opciones.", life: 3000 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarOpciones();
  }, []);

  // 🖼️ Subir imagen a Supabase Storage
  const onUpload = async (event) => {
    const file = event.files[0];
    if (!file) return;

    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const filePath = `productos/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("productos")
      .upload(filePath, file, { upsert: false });

    if (uploadError) {
      toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudo subir la imagen.", life: 3000 });
      return;
    }

    // Guardar ruta en el estado
    setProducto((prev) => ({ ...prev, imagen: fileName }));
  };

  // 📤 Guardar producto
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const {
        nombre,
        tipo,
        estrellas,
        precio,
        preciofull,
        stock,
        idcategoria,
        idsubcategoria,
        idmarca,
        idestatus,
        imagen,
      } = producto;

      // Validación básica
      if (!nombre || !idcategoria || !idsubcategoria || !idmarca || !idestatus) {
        toast.current?.show({ severity: "warn", summary: "Advertencia", detail: "Por favor complete todos los campos obligatorios.", life: 3000 });
        setSubmitting(false);
        return;
      }

      const { data, error } = await supabase
        .from("productos")
        .insert([
          {
            nombre,
            tipo: tipo || null,
            estrellas,
            precio,
            preciofull,
            stock,
            imagen: imagen || null,
            idcategoria,
            idsubcategoria,
            idmarca,
            idestatus,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      toast.current?.show({ severity: "success", summary: "Éxito", detail: "Producto creado correctamente.", life: 2000 });
      setTimeout(() => navigate("/productos"), 1500);
    } catch (err) {
      console.error(err);
      toast.current?.show({ severity: "error", summary: "Error", detail: err.message || "No se pudo crear el producto.", life: 3000 });
    } finally {
      setSubmitting(false);
    }
  };

  // 🔄 Manejador genérico de cambios
  const onInputChange = (field, value) => {
    setProducto((prev) => ({ ...prev, [field]: value }));
  };

  // 🖨️ Template para dropdowns
  const renderDropdown = (value, options, placeholder, field, required = false) => (
    <div className="field">
      <label htmlFor={field} className={required ? "font-bold text-danger" : ""}>
        {placeholder} {required && <span className="text-danger">*</span>}
      </label>
      <Dropdown
        id={field}
        value={value}
        options={options}
        onChange={(e) => onInputChange(field, e.value)}
        optionLabel="nombre"
        optionValue="id"
        placeholder={`Seleccione ${placeholder.toLowerCase()}`}
        className={classNames({ "p-invalid": required && !value })}
        showClear={!required}
      />
    </div>
  );

  return (
    <div className="container mx-auto p-4">
      <Toast ref={toast} />

      <div className="card">
        <h2 className="text-2xl font-bold mb-4">{isEditMode ? "Editar Producto" : "Nuevo Producto"}</h2>

        {loading ? (
          <div className="text-center py-4">Cargando opciones...</div>
        ) : (
          <div className="grid p-fluid" style={{ maxWidth: "800px" }}>
            <div className="field">
              <label htmlFor="nombre" className="font-bold text-danger">
                Nombre <span className="text-danger">*</span>
              </label>
              <InputText
                id="nombre"
                value={producto.nombre}
                onChange={(e) => onInputChange("nombre", e.target.value)}
                className={classNames({ "p-invalid": !producto.nombre })}
              />
            </div>

            <div className="field">
              <label htmlFor="tipo">Tipo</label>
              <InputText
                id="tipo"
                value={producto.tipo}
                onChange={(e) => onInputChange("tipo", e.target.value)}
                placeholder="Ej: Físico, Digital"
              />
            </div>

            <div className="field">
              <label htmlFor="estrellas" className="font-bold text-danger">
                Estrellas <span className="text-danger">*</span>
              </label>
              <InputText
                id="estrellas"
                value={producto.estrellas}
                onChange={(e) => onInputChange("estrellas", e.target.value)}
                placeholder="Ej: ★★★★☆"
                className={classNames({ "p-invalid": !producto.estrellas })}
              />
            </div>

            <div className="field">
              <label htmlFor="precio">Precio</label>
              <InputNumber
                id="precio"
                value={producto.precio}
                onValueChange={(e) => onInputChange("precio", e.value || 0)}
                min={0}
                mode="decimal"
                placeholder="0"
              />
            </div>

            <div className="field">
              <label htmlFor="preciofull">Precio Full</label>
              <InputNumber
                id="preciofull"
                value={producto.preciofull}
                onValueChange={(e) => onInputChange("preciofull", e.value || 0)}
                min={0}
                mode="decimal"
                placeholder="0"
              />
            </div>

            <div className="field">
              <label htmlFor="stock">Stock</label>
              <InputNumber
                id="stock"
                value={producto.stock}
                onValueChange={(e) => onInputChange("stock", e.value || 0)}
                min={0}
                placeholder="0"
              />
            </div>

            {renderDropdown(producto.idestatus, estatus, "Estatus", "idestatus", true)}
            {renderDropdown(producto.idcategoria, categorias, "Categoría", "idcategoria", true)}
            {renderDropdown(producto.idsubcategoria, subcategorias, "Subcategoría", "idsubcategoria", true)}
            {renderDropdown(producto.idmarca, marcas, "Marca", "idmarca", true)}

            <div className="field">
              <label>Imagen del producto</label>
              <FileUpload
                ref={fileUploadRef}
                name="imagen"
                accept="image/*"
                maxFileSize={5000000} // 5MB
                chooseLabel="Seleccionar imagen"
                uploadLabel="Subir"
                cancelLabel="Cancelar"
                customUpload
                uploadHandler={onUpload}
                onSelect={(e) => e.files.length && onUpload(e)}
                onClear={() => onInputChange("imagen", null)}
                className="mt-2"
              />
              {producto.imagen && (
                <div className="mt-2">
                  <img
                    src={`https://ctkmstznoyaxsszowzch.supabase.co/storage/v1/object/public/productos/${producto.imagen}`}
                    alt="Vista previa"
                    style={{ width: "100px", height: "100px", objectFit: "contain" }}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-content-end gap-2 mt-4">
              <Button
                label="Cancelar"
                icon="pi pi-times"
                className="p-button-secondary"
                onClick={() => navigate("/productos")}
              />
              <Button
                label={submitting ? "Guardando..." : "Guardar Producto"}
                icon="pi pi-check"
                className="p-button-success"
                onClick={handleSubmit}
                loading={submitting}
                disabled={submitting}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductoForm;