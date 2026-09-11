import Button from "../components/Button";
import Card from "../components/Card";
import FileCard from "../components/FileCard";
import FileUpload from "../components/FileUpload";
import Loading from "../components/Loading";

function Dashboard() {
  return (
    <>
      <h2>Dashboard</h2>

      <Card>
        <h3>My Files</h3>
        <p>You have no files yet.</p>
      </Card>

      <br />

      <FileUpload />

      <br />

      <FileCard
        name="example.pdf"
        size="2 MB"
      />

      <br />

      <Button>
        Upload File
      </Button>

      <br />

      <Loading />
    </>
  );
}

export default Dashboard;