import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { matters as mattersApi } from "../api/client";
import AppShell from "../components/AppShell";
import Button from "../components/Button";
import FormulationProfile from "../components/FormulationProfile";
import Icon from "../components/Icon";
import styles from "./FormulationProfilePage.module.css";

export default function FormulationProfilePage() {
  const { id } = useParams();
  const [matter, setMatter] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(
    (signal) =>
      mattersApi
        .get(id, { signal })
        .then(setMatter)
        .catch((err) => {
          if (err.name !== "AbortError") setError(err.message);
        }),
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function saveProfile(profile) {
    try {
      setMatter(await mattersApi.update(id, { profile }));
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  return (
    <AppShell>
      <Link to={`/matters/${id}`} className={styles.back}>
        <Icon name="arrowLeft" size={14} />
        Back to matter
      </Link>

      <div className={styles.header}>
        <p className={styles.eyebrow}>Matter profile</p>
        <h1>Formulation profile</h1>
        <p>
          Add product details once. AyurVidhi uses them as background when
          answering questions about this formulation.
        </p>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {matter && (
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <div>
              <p className={styles.cardLabel}>Saved matter</p>
              <h2>{matter.title}</h2>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => window.close()}
            >
              Close
            </Button>
          </div>
          <FormulationProfile
            profile={matter.profile || {}}
            onSave={saveProfile}
          />
        </section>
      )}
    </AppShell>
  );
}
